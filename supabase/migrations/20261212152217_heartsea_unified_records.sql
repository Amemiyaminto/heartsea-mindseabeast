-- Additive account record deletion markers. No answers or result text are retained here.
CREATE TABLE heartsea.record_deletions(user_id text NOT NULL REFERENCES heartsea.users(id) ON DELETE CASCADE,client_id text NOT NULL,deleted_at text NOT NULL,PRIMARY KEY(user_id,client_id));
ALTER TABLE heartsea.record_deletions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON heartsea.record_deletions FROM PUBLIC,anon,authenticated;
GRANT ALL ON heartsea.record_deletions TO service_role;
-- Serialize account record writes, including stale-device uploads and deletions.
-- Unchanged operations still run through v2/v1 in the same transaction.
CREATE FUNCTION public.heartsea_backend_v3(operations jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=heartsea,pg_temp AS $fn$
DECLARE item jsonb; a jsonb; rows jsonb; changed integer; output jsonb:='[]'::jsonb;
BEGIN
 IF jsonb_typeof(operations) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid operation batch'; END IF;
 IF jsonb_array_length(operations)>100 THEN RAISE EXCEPTION 'Invalid operation batch'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(operations) LOOP
  a:=item->'args'; rows:='[]'::jsonb; changed:=0;
  IF jsonb_typeof(a) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
  CASE item->>'operation'
   WHEN 'record_deletions' THEN
    IF jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT client_id FROM record_deletions WHERE user_id=(a->>0)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'record_deleted' THEN
    IF jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT client_id FROM record_deletions WHERE user_id=(a->>0) AND client_id=(a->>1)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'record_delete_mark' THEN
    IF jsonb_array_length(a)<>3 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(a->>0,0));
    INSERT INTO record_deletions(user_id,client_id,deleted_at) VALUES((a->>0),(a->>1),(a->>2)) ON CONFLICT(user_id,client_id) DO NOTHING;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'records_delete_mark_all' THEN
    IF jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(a->>1,0));
    INSERT INTO record_deletions(user_id,client_id,deleted_at) SELECT user_id,client_id,(a->>0) FROM attempts WHERE user_id=(a->>1) ON CONFLICT(user_id,client_id) DO NOTHING;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'attempt_client' THEN
    IF jsonb_array_length(a)<>2 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (SELECT client_id FROM attempts WHERE id=(a->>0) AND user_id=(a->>1)) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'state_records_prune' THEN
    IF jsonb_array_length(a)<>4 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(a->>0,0));
    UPDATE member_states m SET payload_json=jsonb_set(m.payload_json::jsonb,'{history,records}',coalesce((SELECT jsonb_agg(r) FROM jsonb_array_elements(m.payload_json::jsonb#>'{history,records}') r WHERE NOT EXISTS(SELECT 1 FROM record_deletions d WHERE d.user_id=a->>0 AND d.client_id=r->>'id')),'[]'::jsonb))::text,revision=revision+1,updated_at=a->>1
     WHERE m.user_id=a->>2 AND EXISTS(SELECT 1 FROM jsonb_array_elements(m.payload_json::jsonb#>'{history,records}') r JOIN record_deletions d ON d.client_id=r->>'id' WHERE d.user_id=a->>3);
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'state_insert','state_update' THEN
    IF (item->>'operation'='state_insert' AND jsonb_array_length(a)<>4) OR (item->>'operation'='state_update' AND jsonb_array_length(a)<>5) THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(CASE WHEN item->>'operation'='state_insert' THEN a->>0 ELSE a->>2 END,0));
    IF item->>'operation'='state_insert' THEN
     a:=jsonb_set(a,'{1}',to_jsonb(jsonb_set((a->>1)::jsonb,'{history,records}',coalesce((SELECT jsonb_agg(r) FROM jsonb_array_elements((a->>1)::jsonb#>'{history,records}') r WHERE NOT EXISTS(SELECT 1 FROM record_deletions d WHERE d.user_id=a->>0 AND d.client_id=r->>'id')),'[]'::jsonb))::text));
    ELSE
     a:=jsonb_set(a,'{0}',to_jsonb(jsonb_set((a->>0)::jsonb,'{history,records}',coalesce((SELECT jsonb_agg(r) FROM jsonb_array_elements((a->>0)::jsonb#>'{history,records}') r WHERE NOT EXISTS(SELECT 1 FROM record_deletions d WHERE d.user_id=a->>2 AND d.client_id=r->>'id')),'[]'::jsonb))::text));
    END IF;
    output:=output||public.heartsea_backend_v2(jsonb_build_array(jsonb_set(item,'{args}',a)));
   WHEN 'attempt_insert' THEN
    IF jsonb_array_length(a)<>8 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(a->>1,0));
    IF EXISTS(SELECT 1 FROM record_deletions WHERE user_id=a->>1 AND client_id=a->>2) THEN RAISE EXCEPTION USING ERRCODE='P0410',MESSAGE='Record deleted'; END IF;
    output:=output||public.heartsea_backend_v2(jsonb_build_array(item));
   ELSE output:=output||public.heartsea_backend_v2(jsonb_build_array(item));
  END CASE;
 END LOOP;
 RETURN output;
END;
$fn$;
REVOKE ALL ON FUNCTION public.heartsea_backend_v3(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.heartsea_backend_v3(jsonb) TO service_role;
