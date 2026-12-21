-- Opaque invitations point to private immutable attempts. Deleting the host attempt revokes its link.
CREATE TABLE heartsea.friend_invites(
 token text PRIMARY KEY,
 user_id text NOT NULL REFERENCES heartsea.users(id) ON DELETE CASCADE,
 attempt_id text NOT NULL UNIQUE REFERENCES heartsea.attempts(id) ON DELETE CASCADE,
 created_at text NOT NULL,
 expires_at text NOT NULL
);
CREATE INDEX friend_invite_owner ON heartsea.friend_invites(user_id);
ALTER TABLE heartsea.friend_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON heartsea.friend_invites FROM PUBLIC,anon,authenticated;
GRANT ALL ON heartsea.friend_invites TO service_role;
CREATE FUNCTION public.heartsea_backend_v4(operations jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=heartsea,pg_temp AS $fn$
DECLARE item jsonb; a jsonb; rows jsonb; changed integer; output jsonb:='[]'::jsonb;
BEGIN
 IF jsonb_typeof(operations) IS DISTINCT FROM 'array' OR jsonb_array_length(operations)>100 THEN RAISE EXCEPTION 'Invalid operation batch'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(operations) LOOP
  a:=item->'args'; rows:='[]'::jsonb; changed:=0;
  IF jsonb_typeof(a) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
  CASE item->>'operation'
   WHEN 'friend_invite_get' THEN
    IF jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows FROM (
     SELECT f.token,f.user_id,f.expires_at,s.client_id,s.snapshot_json FROM friend_invites f JOIN attempts s ON s.id=f.attempt_id WHERE f.token=a->>0
    ) q;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'friend_invite_insert' THEN
    IF jsonb_array_length(a)<>5 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(a->>1,0));
    PERFORM 1 FROM users WHERE id=a->>1 AND cloud=1 FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Recording paused'; END IF;
    PERFORM 1 FROM attempts WHERE id=a->>2 AND user_id=a->>1 AND snapshot_json::jsonb#>>'{friend,role}'='host';
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid invitation owner'; END IF;
    IF NOT EXISTS(SELECT 1 FROM friend_invites WHERE attempt_id=a->>2) THEN
     IF NOT EXISTS(SELECT 1 FROM attempts WHERE id=a->>2 AND snapshot_json::jsonb#>>'{friend,token}'=a->>0) THEN RAISE EXCEPTION 'Invalid invitation token'; END IF;
     INSERT INTO friend_invites(token,user_id,attempt_id,created_at,expires_at) VALUES(a->>0,a->>1,a->>2,a->>3,a->>4) ON CONFLICT(attempt_id) DO NOTHING;
     GET DIAGNOSTICS changed=ROW_COUNT;
    END IF;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   WHEN 'friend_guess_insert' THEN
    IF jsonb_array_length(a)<>10 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(a->>1,0));
    PERFORM 1 FROM users WHERE id=a->>1 AND cloud=1 FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0403',MESSAGE='Recording paused'; END IF;
    IF EXISTS(SELECT 1 FROM record_deletions WHERE user_id=a->>1 AND client_id=a->>2) THEN RAISE EXCEPTION USING ERRCODE='P0410',MESSAGE='Record deleted'; END IF;
    PERFORM 1 FROM friend_invites WHERE token=a->>8 AND expires_at>a->>9 AND user_id<>a->>1 FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE='P0410',MESSAGE='Invitation unavailable'; END IF;
    INSERT INTO attempts(id,user_id,client_id,version_id,received_at,source,fingerprint,snapshot_json)
     VALUES(a->>0,a->>1,a->>2,a->>3,a->>4,a->>5,a->>6,a->>7) ON CONFLICT(id) DO NOTHING;
    GET DIAGNOSTICS changed=ROW_COUNT;
    output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',changed)));
   ELSE output:=output||public.heartsea_backend_v3(jsonb_build_array(item));
  END CASE;
 END LOOP;
 RETURN output;
END;
$fn$;
REVOKE ALL ON FUNCTION public.heartsea_backend_v4(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.heartsea_backend_v4(jsonb) TO service_role;
