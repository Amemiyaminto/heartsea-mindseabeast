import fs from 'node:fs';
import {OPERATIONS} from '../server/postgres-operations.mjs';
const file=process.argv[2];if(!file)throw Error('Pass an existing CLI-created migration file');
const schema=`-- Heartsea members: private data schema; no client write grants.\nCREATE SCHEMA heartsea;
REVOKE ALL ON SCHEMA heartsea FROM PUBLIC,anon;
GRANT USAGE ON SCHEMA heartsea TO service_role,authenticated;
CREATE TABLE heartsea.users(
 id text PRIMARY KEY CHECK(id ~ '^supabase:[0-9a-f-]{36}$'),
 auth_user_id uuid GENERATED ALWAYS AS (substring(id from 10)::uuid) STORED UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
 created_at text NOT NULL,cloud integer NOT NULL DEFAULT 0 CHECK(cloud IN(0,1)),statistics integer NOT NULL DEFAULT 0 CHECK(statistics IN(0,1)),CHECK(statistics<=cloud));
CREATE TABLE heartsea.test_versions(id text PRIMARY KEY,test_id text NOT NULL,questionnaire_version text NOT NULL,definition_json text NOT NULL,published_at text NOT NULL);
CREATE TABLE heartsea.result_templates(version_id text PRIMARY KEY REFERENCES heartsea.test_versions(id),definition_json text NOT NULL);
CREATE TABLE heartsea.attempts(id text PRIMARY KEY,user_id text NOT NULL REFERENCES heartsea.users(id) ON DELETE CASCADE,client_id text NOT NULL,version_id text NOT NULL REFERENCES heartsea.test_versions(id),received_at text NOT NULL,source text NOT NULL CHECK(source IN('completed','local-import')),fingerprint text NOT NULL,snapshot_json text NOT NULL,UNIQUE(user_id,client_id));
CREATE INDEX attempt_owner_time ON heartsea.attempts(user_id,received_at,id);
CREATE INDEX attempt_version_time ON heartsea.attempts(version_id,received_at);
CREATE TABLE heartsea.answers(attempt_id text NOT NULL REFERENCES heartsea.attempts(id) ON DELETE CASCADE,ordinal integer NOT NULL CHECK(ordinal>=0),question_id text NOT NULL,value integer NOT NULL,PRIMARY KEY(attempt_id,ordinal));
CREATE TABLE heartsea.consents(id text PRIMARY KEY,user_id text NOT NULL REFERENCES heartsea.users(id) ON DELETE CASCADE,notice_version text NOT NULL,cloud integer NOT NULL CHECK(cloud IN(0,1)),statistics integer NOT NULL CHECK(statistics IN(0,1)),recorded_at text NOT NULL);
CREATE INDEX consent_owner ON heartsea.consents(user_id);
CREATE TABLE heartsea.statistics_cache(key text PRIMARY KEY,created_at text NOT NULL,data_json text NOT NULL);
CREATE TABLE heartsea.member_preferences(user_id text PRIMARY KEY REFERENCES heartsea.users(id) ON DELETE CASCADE,enabled integer NOT NULL CHECK(enabled IN(0,1)),notice_version text NOT NULL,updated_at text NOT NULL);
CREATE TABLE heartsea.member_states(user_id text PRIMARY KEY REFERENCES heartsea.users(id) ON DELETE CASCADE,revision integer NOT NULL CHECK(revision>0),payload_json text NOT NULL,updated_at text NOT NULL);
-- Verified owner emails are provisioned separately, never taken from user_metadata or browser input.
CREATE TABLE heartsea.administrators(email text PRIMARY KEY CHECK(email=lower(email)));
`;
let sql=schema;
for(const table of ['users','test_versions','result_templates','attempts','answers','consents','statistics_cache','member_preferences','member_states','administrators'])sql+=`ALTER TABLE heartsea.${table} ENABLE ROW LEVEL SECURITY;\n`;
sql+=`REVOKE ALL ON ALL TABLES IN SCHEMA heartsea FROM PUBLIC,anon,authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA heartsea TO service_role;
GRANT SELECT ON heartsea.users,heartsea.attempts,heartsea.answers,heartsea.consents,heartsea.member_preferences,heartsea.member_states TO authenticated;
CREATE POLICY own_profile ON heartsea.users FOR SELECT TO authenticated USING(auth_user_id=(SELECT auth.uid()));
`;
for(const table of ['attempts','consents','member_preferences','member_states'])sql+=`CREATE POLICY own_records ON heartsea.${table} FOR SELECT TO authenticated USING(user_id='supabase:'||(SELECT auth.uid())::text);\n`;
sql+=`CREATE POLICY own_answers ON heartsea.answers FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM heartsea.attempts a WHERE a.id=attempt_id AND a.user_id='supabase:'||(SELECT auth.uid())::text));
-- Only the authenticated server can invoke this fixed operation dispatcher.
-- No dynamic SQL, caller-supplied query, SECURITY DEFINER or browser write permission.
CREATE FUNCTION public.heartsea_backend(operations jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=heartsea,pg_temp AS $fn$
DECLARE item jsonb; a jsonb; rows jsonb; changed integer; output jsonb:='[]'::jsonb;
BEGIN
 IF jsonb_typeof(operations)<>'array' OR jsonb_array_length(operations)>100 THEN RAISE EXCEPTION 'Invalid operation batch'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(operations) LOOP
  a:=item->'args'; rows:='[]'::jsonb; changed:=0;
  CASE item->>'operation'
`;
if(process.argv.includes('--rpc-only'))sql=sql.slice(sql.indexOf('CREATE FUNCTION public.heartsea_backend')).replace('CREATE FUNCTION','CREATE OR REPLACE FUNCTION');
for(const op of OPERATIONS){
 let n=0,query=op.sql.replace(/\?/g,()=>{const i=n++;return op.integers.includes(i)?`(a->>${i})::integer`:`(a->>${i})`;});
 sql+=`   WHEN '${op.name}' THEN\n    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>${n} THEN RAISE EXCEPTION 'Invalid arguments'; END IF;\n`;
 if(op.sql.startsWith('SELECT'))sql+=`    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (${query}) q;\n`;
 else{
  if(op.name==='stats_clear')query+=' WHERE key IS NOT NULL';
  if(op.name==='stats_save')query+=' ON CONFLICT(key) DO UPDATE SET created_at=excluded.created_at,data_json=excluded.data_json';
  sql+=`    ${query};\n    GET DIAGNOSTICS changed=ROW_COUNT;\n`;
 }
 sql+=`    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));\n`;
}
sql+=`   ELSE RAISE EXCEPTION 'Unknown operation';
  END CASE;
 END LOOP;
 RETURN output;
END;
$fn$;
REVOKE ALL ON FUNCTION public.heartsea_backend(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.heartsea_backend(jsonb) TO service_role;
`;
if(process.argv.includes('--rpc-only'))sql=sql.slice(0,sql.indexOf('REVOKE ALL ON FUNCTION'));
if(fs.existsSync(file)&&fs.readFileSync(file,'utf8').trim())throw Error('Refusing to overwrite an existing migration');
fs.writeFileSync(file,sql);console.log('Generated private schema and fixed transaction RPC in '+file);
