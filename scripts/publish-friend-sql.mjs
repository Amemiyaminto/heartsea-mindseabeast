import fs from 'node:fs';
const e=JSON.parse(fs.readFileSync('server/published-catalog.json','utf8')).find(e=>e.testId==='friendship');
const q=v=>"'"+String(v).replaceAll("'","''")+"'",definition=JSON.stringify(e.definition),templates=JSON.stringify(e.resultTemplates);
const sql=`BEGIN;
INSERT INTO heartsea.test_versions(id,test_id,questionnaire_version,definition_json,published_at) VALUES(${[e.id,e.testId,e.questionnaireVersion,definition,e.publishedAt].map(q).join(',')}) ON CONFLICT(id) DO NOTHING;
INSERT INTO heartsea.result_templates(version_id,definition_json) VALUES(${q(e.id)},${q(templates)}) ON CONFLICT(version_id) DO NOTHING;
DO $verify$ BEGIN
 IF NOT EXISTS(SELECT 1 FROM heartsea.test_versions v JOIN heartsea.result_templates t ON t.version_id=v.id WHERE v.id=${q(e.id)} AND v.definition_json=${q(definition)} AND t.definition_json=${q(templates)}) THEN RAISE EXCEPTION 'Friendship catalog content mismatch'; END IF;
END; $verify$;
COMMIT;
SELECT test_id,questionnaire_version FROM heartsea.test_versions WHERE id=${q(e.id)};
`;
fs.mkdirSync('outputs/supabase',{recursive:true});fs.writeFileSync('outputs/supabase/publish-friendship.sql',sql);console.log('Prepared append-only friendship release SQL.');
