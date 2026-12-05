-- Additive adapter: reuse the existing audited transaction operations.
-- Only the consent read changes; old RPC and all existing data remain intact.
CREATE FUNCTION public.heartsea_backend_v2(operations jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path=heartsea,pg_temp AS $fn$
DECLARE item jsonb; a jsonb; rows jsonb; output jsonb:='[]'::jsonb;
BEGIN
 IF jsonb_typeof(operations) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid operation batch'; END IF;
 IF jsonb_array_length(operations)>100 THEN RAISE EXCEPTION 'Invalid operation batch'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(operations) LOOP
  IF item->>'operation'='member_preferences' THEN
   a:=item->'args';
   IF jsonb_typeof(a) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
   IF jsonb_array_length(a)<>1 THEN RAISE EXCEPTION 'Invalid arguments'; END IF;
   SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) INTO rows
   FROM (SELECT enabled,notice_version FROM member_preferences WHERE user_id=(a->>0)) q;
   output:=output||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',0)));
  ELSE
   output:=output||public.heartsea_backend(jsonb_build_array(item));
  END IF;
 END LOOP;
 RETURN output;
END;
$fn$;
REVOKE ALL ON FUNCTION public.heartsea_backend_v2(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.heartsea_backend_v2(jsonb) TO service_role;
