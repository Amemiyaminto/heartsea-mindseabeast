CREATE FUNCTION public.heartsea_backend_v2(operations jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=heartsea,pg_temp AS $fn$
DECLARE item jsonb; a jsonb; rows jsonb; changed integer; output jsonb:='[]'::jsonb;
BEGIN
 IF jsonb_typeof(operations)<>'array' OR jsonb_array_length(operations)>100 THEN RAISE EXCEPTION 'Invalid operation batch'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(operations) LOOP
  a:=item->'args'; rows:='[]'::jsonb; changed:=0;
  CASE item->>'operation'
   WHEN 'health' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>0 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT id FROM users LIMIT 1) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'profile' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT cloud,statistics FROM users WHERE id=(a->>0)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'catalog' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT v.*,t.definition_json AS template_json FROM test_versions v JOIN result_templates t ON t.version_id=v.id WHERE v.id=(a->>0)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'version_insert' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>5 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO test_versions(id,test_id,questionnaire_version,definition_json,published_at) VALUES((a->>0),(a->>1),(a->>2),(a->>3),(a->>4)) ON CONFLICT(id) DO NOTHING;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'template_insert' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO result_templates(version_id,definition_json) VALUES((a->>0),(a->>1)) ON CONFLICT(version_id) DO NOTHING;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'stats_cache' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT data_json FROM statistics_cache WHERE key=(a->>0)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'stats_rows' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>0 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT snapshot_json,version_id FROM (
 SELECT a.snapshot_json,a.version_id,ROW_NUMBER() OVER(PARTITION BY a.user_id,a.version_id ORDER BY a.received_at DESC,a.id DESC) AS rank
 FROM attempts a JOIN users u ON u.id=a.user_id WHERE a.source='completed' AND u.statistics=1
 ) WHERE rank=1) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'stats_clear' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>0 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM statistics_cache WHERE key IS NOT NULL;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'stats_save' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>3 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO statistics_cache(key,created_at,data_json) VALUES((a->>0),(a->>1),(a->>2)) ON CONFLICT(key) DO UPDATE SET created_at=excluded.created_at,data_json=excluded.data_json;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'preferences_save' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>4 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO users(id,created_at,cloud,statistics) VALUES((a->>0),(a->>1),(a->>2)::integer,(a->>3)::integer) ON CONFLICT(id) DO UPDATE SET cloud=excluded.cloud,statistics=excluded.statistics;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'consent_insert' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>6 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO consents(id,user_id,notice_version,cloud,statistics,recorded_at) VALUES((a->>0),(a->>1),(a->>2),(a->>3)::integer,(a->>4)::integer,(a->>5));
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_exists' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT fingerprint,snapshot_json,source FROM attempts WHERE id=(a->>0) AND user_id=(a->>1)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_count' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT COUNT(*) AS count FROM attempts WHERE user_id=(a->>0) AND received_at>(a->>1)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_insert' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>8 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO attempts(id,user_id,client_id,version_id,received_at,source,fingerprint,snapshot_json) VALUES((a->>0),(a->>1),(a->>2),(a->>3),(a->>4),(a->>5),(a->>6),(a->>7)) ON CONFLICT(id) DO NOTHING;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'answer_insert' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>4 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO answers(attempt_id,ordinal,question_id,value) VALUES((a->>0),(a->>1)::integer,(a->>2),(a->>3)::integer) ON CONFLICT(attempt_id,ordinal) DO NOTHING;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_stored' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT snapshot_json,fingerprint,source FROM attempts WHERE id=(a->>0) AND user_id=(a->>1)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_list' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT id,client_id,received_at,source,snapshot_json FROM attempts WHERE user_id=(a->>0) ORDER BY received_at DESC,id DESC LIMIT 21) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_page' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>4 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT id,client_id,received_at,source,snapshot_json FROM attempts WHERE user_id=(a->>0) AND (received_at<(a->>1) OR (received_at=(a->>2) AND id<(a->>3))) ORDER BY received_at DESC,id DESC LIMIT 21) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_get' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT snapshot_json,source FROM attempts WHERE id=(a->>0) AND user_id=(a->>1)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'answers_delete_one' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>3 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM answers WHERE attempt_id=(a->>0) AND EXISTS(SELECT 1 FROM attempts WHERE id=(a->>1) AND user_id=(a->>2));
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_delete_one' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM attempts WHERE id=(a->>0) AND user_id=(a->>1);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'answers_delete_all' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM answers WHERE attempt_id IN (SELECT id FROM attempts WHERE user_id=(a->>0));
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempts_delete' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM attempts WHERE user_id=(a->>0);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'consents_delete' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM consents WHERE user_id=(a->>0);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'preferences_clear' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    UPDATE users SET cloud=0,statistics=0 WHERE id=(a->>0);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'state_delete_all' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM member_states WHERE user_id=(a->>0);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'member_preferences_delete' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM member_preferences WHERE user_id=(a->>0);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'profile_delete' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    DELETE FROM users WHERE id=(a->>0);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'member_preferences' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT enabled,notice_version FROM member_preferences WHERE user_id=(a->>0)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'statistics_preference' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT statistics FROM users WHERE id=(a->>0)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'member_profile_save' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>3 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO users(id,created_at,cloud,statistics) VALUES((a->>0),(a->>1),(a->>2)::integer,0) ON CONFLICT(id) DO UPDATE SET cloud=CASE WHEN excluded.cloud=1 THEN 1 ELSE users.cloud END;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'member_preferences_save' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>4 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO member_preferences(user_id,enabled,notice_version,updated_at) VALUES((a->>0),(a->>1)::integer,(a->>2),(a->>3)) ON CONFLICT(user_id) DO UPDATE SET enabled=excluded.enabled,notice_version=excluded.notice_version,updated_at=excluded.updated_at;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'state_get' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT revision,payload_json,updated_at FROM member_states WHERE user_id=(a->>0)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'state_insert' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>4 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    INSERT INTO member_states(user_id,revision,payload_json,updated_at) SELECT (a->>0),1,(a->>1),(a->>2) WHERE EXISTS(SELECT 1 FROM member_preferences WHERE user_id=(a->>3) AND enabled=1) ON CONFLICT(user_id) DO NOTHING;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'state_update' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>5 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    UPDATE member_states SET revision=revision+1,payload_json=(a->>0),updated_at=(a->>1) WHERE user_id=(a->>2) AND revision=(a->>3)::integer AND EXISTS(SELECT 1 FROM member_preferences WHERE user_id=(a->>4) AND enabled=1);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'state_tombstone' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>3 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    UPDATE member_states SET revision=revision+1,payload_json='null',updated_at=(a->>0) WHERE user_id=(a->>1) AND revision=(a->>2)::integer;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'member_preferences_pause' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    UPDATE member_preferences SET enabled=0,updated_at=(a->>0) WHERE user_id=(a->>1);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'administrator' THEN
    IF jsonb_typeof(a)<>'array' OR jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT email FROM administrators WHERE email=(a->>0)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   ELSE RAISE EXCEPTION 'Unknown operation';
  END CASE;
 END LOOP;
 RETURN output;
END;
$fn$;

REVOKE ALL ON FUNCTION public.heartsea_backend_v2(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.heartsea_backend_v2(jsonb) TO service_role;
