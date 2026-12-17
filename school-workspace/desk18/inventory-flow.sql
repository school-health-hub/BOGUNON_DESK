-- Independent development candidate. Never run against an operating database.
BEGIN;
DO $$BEGIN IF current_setting('bogunon.ws_install_mode',true) IS DISTINCT FROM 'isolated' THEN RAISE EXCEPTION 'isolated_test_only'; END IF; END$$;
SET LOCAL ROLE ws_owner;
CREATE TABLE workspace.shared_inventory_purchase_plans (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), school_id uuid NOT NULL REFERENCES workspace.schools,
 purchase_id uuid NOT NULL,line_id text NOT NULL CHECK(length(line_id) BETWEEN 1 AND 100),
 name text NOT NULL CHECK(length(name) BETWEEN 1 AND 80),specification text NOT NULL CHECK(length(specification)<=100),
 quantity numeric NOT NULL CHECK(quantity>0 AND quantity<=1000000000 AND scale(quantity)<=3),unit text NOT NULL CHECK(length(unit) BETWEEN 1 AND 12),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),item_id uuid,received_at timestamptz,cancelled_at timestamptz,
 UNIQUE(school_id,purchase_id,line_id),FOREIGN KEY(school_id,item_id) REFERENCES workspace.shared_inventory_items(school_id,item_id)
);
CREATE TABLE workspace.shared_inventory_initial_imports (
 school_id uuid NOT NULL REFERENCES workspace.schools,fingerprint text NOT NULL CHECK(length(fingerprint)=64),
 payload_hash jsonb NOT NULL,result jsonb NOT NULL,PRIMARY KEY(school_id,fingerprint)
);
ALTER TABLE workspace.shared_inventory_purchase_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace.shared_inventory_purchase_plans FORCE ROW LEVEL SECURITY;
ALTER TABLE workspace.shared_inventory_initial_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace.shared_inventory_initial_imports FORCE ROW LEVEL SECURITY;
REVOKE ALL ON workspace.shared_inventory_purchase_plans,workspace.shared_inventory_initial_imports FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT,INSERT,UPDATE ON workspace.shared_inventory_purchase_plans TO ws_runtime;
GRANT SELECT,INSERT ON workspace.shared_inventory_initial_imports TO ws_runtime;
CREATE POLICY desk18_plans_read ON workspace.shared_inventory_purchase_plans FOR SELECT TO ws_runtime USING(workspace_private.s07_permission(school_id,'inventory.read'));
CREATE POLICY desk18_plans_write ON workspace.shared_inventory_purchase_plans FOR ALL TO ws_runtime USING(workspace_private.s07_permission(school_id,'inventory.manage')) WITH CHECK(workspace_private.s07_permission(school_id,'inventory.manage'));
CREATE POLICY desk18_imports ON workspace.shared_inventory_initial_imports FOR ALL TO ws_runtime USING(workspace_private.s07_permission(school_id,'inventory.manage')) WITH CHECK(workspace_private.s07_permission(school_id,'inventory.manage'));
RESET ROLE;
CREATE FUNCTION workspace_private.desk18_inventory_flow(s uuid,p jsonb,ev bigint,r uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE op text:=p->>'op';rec jsonb;h jsonb;row jsonb;result jsonb;created jsonb;item uuid;loc uuid;n integer:=0;plan workspace.shared_inventory_purchase_plans;prior workspace.shared_inventory_initial_imports;ident jsonb;seen jsonb:='{}';meta jsonb:='{}';lotkeys jsonb:='{}';lotkey text;k text;
BEGIN
 PERFORM workspace_private.enter(s);
 IF NOT workspace_private.s07_permission(s,'inventory.read') THEN RAISE EXCEPTION 'access_denied'; END IF;
 IF p IS NULL OR jsonb_typeof(p)<>'object' OR octet_length(p::text)>262144 THEN RAISE EXCEPTION 'input_rejected'; END IF;
 IF op='pending' THEN
  IF p-ARRAY['op']<>'{}' THEN RAISE EXCEPTION 'input_rejected'; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(q) ORDER BY q.created_at,q.id),'[]') INTO result FROM workspace.shared_inventory_purchase_plans q WHERE school_id=s AND received_at IS NULL AND cancelled_at IS NULL;
  RETURN result;
 END IF;
 IF workspace_private.member_role(s) NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER') OR NOT workspace_private.s07_permission(s,'inventory.manage') OR NOT workspace_private.s07_permission(s,'inventory.receive') THEN RAISE EXCEPTION 'access_denied'; END IF;
 IF ev IS DISTINCT FROM 0 OR r IS NULL OR p->>'consent' IS DISTINCT FROM 'true' OR op NOT IN('initial_import','plan','receive_plan','cancel_plan') THEN RAISE EXCEPTION 'input_rejected'; END IF;
 -- Serialize each school flow, including two distinct retry IDs for the same purchase/file.
 PERFORM pg_advisory_xact_lock(hashtextextended('desk18:inventory:'||s::text,0));
 h:=workspace_private.s03_hash(p);rec:=workspace_private.receipt(s,r,'desk18_flow',h);IF rec IS NOT NULL THEN RETURN rec;END IF;
 IF op IN('initial_import','plan') THEN
  IF jsonb_typeof(p->'rows') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'rows') NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'input_rejected'; END IF;
 END IF;
 IF op='initial_import' THEN
  IF p-ARRAY['op','consent','rows','fingerprint']<>'{}' OR p->>'fingerprint' !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'input_rejected'; END IF;
  SELECT * INTO prior FROM workspace.shared_inventory_initial_imports WHERE school_id=s AND fingerprint=p->>'fingerprint';
  IF FOUND THEN IF prior.payload_hash IS DISTINCT FROM h THEN RAISE EXCEPTION 'idempotency_conflict';END IF;RETURN prior.result; END IF;
  FOR row IN SELECT value FROM jsonb_array_elements(p->'rows') LOOP
   IF row-ARRAY['name','category','specification','unit','quantity','minimum_quantity','location','expiry_date','note']<>'{}' OR (row->>'quantity')::numeric<0 OR row->>'quantity' IS NULL THEN RAISE EXCEPTION 'input_rejected'; END IF;
   lotkey:=jsonb_build_array(row->>'name',row->>'specification',row->>'unit',row->>'expiry_date')::text;
   IF lotkeys?lotkey THEN RAISE EXCEPTION 'duplicate_row_conflict';END IF;lotkeys:=lotkeys||jsonb_build_object(lotkey,true);
   ident:=jsonb_build_array(row->>'name',row->>'specification',row->>'unit');k:=ident::text;
   IF NOT seen?k THEN
    IF EXISTS(SELECT 1 FROM workspace.shared_inventory_items WHERE school_id=s AND item_name=row->>'name' AND specification=row->>'specification' AND unit=row->>'unit') THEN RAISE EXCEPTION 'existing_stock_conflict'; END IF;
    loc:=NULL;
    IF coalesce(row->>'location','')<>'' THEN
     SELECT location_id INTO loc FROM workspace.shared_inventory_locations WHERE school_id=s AND name=row->>'location' AND active;
     IF loc IS NULL THEN created:=workspace_private.s07_write(s,'location',jsonb_build_object('name',row->>'location','active',true),0,gen_random_uuid());loc:=(created->>'location_id')::uuid;END IF;
    END IF;
    created:=workspace_private.s07_write(s,'create',jsonb_build_object('name',row->>'name','category',row->>'category','specification',row->>'specification','unit',row->>'unit','minimum_quantity',row->'minimum_quantity','location_id',loc,'active',true),0,gen_random_uuid());item:=(created->>'item_id')::uuid;seen:=seen||jsonb_build_object(k,item);
   ELSE IF meta->k IS DISTINCT FROM jsonb_build_array(row->>'category',row->'minimum_quantity',row->>'location') THEN RAISE EXCEPTION 'inconsistent_item_metadata';END IF;item:=(seen->>k)::uuid;END IF;
   meta:=meta||jsonb_build_object(k,jsonb_build_array(row->>'category',row->'minimum_quantity',row->>'location'));
   IF (row->>'quantity')::numeric>0 THEN PERFORM workspace_private.s07_write(s,'receive',jsonb_build_object('item_id',item,'quantity',row->'quantity','expiry_date',row->>'expiry_date','received_date',workspace_private.s07_today(),'reason',coalesce(row->>'note','초기 재고 일괄 등록')),0,gen_random_uuid());END IF;
   n:=n+1;
  END LOOP;
  result:=jsonb_build_object('imported',n);INSERT INTO workspace.shared_inventory_initial_imports VALUES(s,p->>'fingerprint',h,result);
 ELSIF op='plan' THEN
  IF p-ARRAY['op','consent','rows','purchase_id']<>'{}' THEN RAISE EXCEPTION 'input_rejected'; END IF;
  FOR row IN SELECT value FROM jsonb_array_elements(p->'rows') LOOP
   IF row-ARRAY['line_id','name','specification','quantity','unit']<>'{}' OR NOT workspace_private.s04_safe(row->>'name',coalesce(row->>'specification','')||' '||coalesce(row->>'unit','')) THEN RAISE EXCEPTION 'input_rejected'; END IF;
   SELECT * INTO plan FROM workspace.shared_inventory_purchase_plans WHERE school_id=s AND purchase_id=(p->>'purchase_id')::uuid AND line_id=row->>'line_id';
   IF FOUND THEN
    IF jsonb_build_object('line_id',plan.line_id,'name',plan.name,'specification',plan.specification,'quantity',plan.quantity,'unit',plan.unit) IS DISTINCT FROM row THEN RAISE EXCEPTION 'idempotency_conflict';END IF;
   ELSE INSERT INTO workspace.shared_inventory_purchase_plans(school_id,purchase_id,line_id,name,specification,quantity,unit) VALUES(s,(p->>'purchase_id')::uuid,row->>'line_id',row->>'name',row->>'specification',(row->>'quantity')::numeric,row->>'unit');END IF;
   n:=n+1;
  END LOOP;result:=jsonb_build_object('planned',n);
 ELSIF op='cancel_plan' THEN
  IF p-ARRAY['op','consent','id']<>'{}' THEN RAISE EXCEPTION 'input_rejected';END IF;
  UPDATE workspace.shared_inventory_purchase_plans SET cancelled_at=clock_timestamp() WHERE school_id=s AND id=(p->>'id')::uuid AND received_at IS NULL AND cancelled_at IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'purchase_conflict';END IF;result:=jsonb_build_object('cancelled',true);
 ELSE
  IF p-ARRAY['op','consent','id','item_id','quantity','expiry_date','received_date']<>'{}' THEN RAISE EXCEPTION 'input_rejected'; END IF;
  SELECT * INTO plan FROM workspace.shared_inventory_purchase_plans WHERE school_id=s AND id=(p->>'id')::uuid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'access_denied';END IF;
  IF plan.received_at IS NOT NULL OR plan.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'already_received_conflict';END IF;
  item:=(p->>'item_id')::uuid;
  IF item IS NULL THEN RAISE EXCEPTION 'input_rejected';END IF;
  result:=workspace_private.s07_write(s,'receive',jsonb_build_object('item_id',item,'quantity',p->'quantity','expiry_date',p->>'expiry_date','received_date',p->>'received_date','reason','구매 예정 물품 입고 확인'),0,gen_random_uuid());
  UPDATE workspace.shared_inventory_purchase_plans SET item_id=item,received_at=clock_timestamp() WHERE id=plan.id AND school_id=s;
 END IF;
 RETURN workspace_private.finish(s,r,'desk18_flow',h,result,NULL);
END$$;
ALTER FUNCTION workspace_private.desk18_inventory_flow(uuid,jsonb,bigint,uuid) OWNER TO ws_runtime;
REVOKE ALL ON FUNCTION workspace_private.desk18_inventory_flow(uuid,jsonb,bigint,uuid) FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION public.ws_v1_inventory_flow(p_school_id uuid,p_payload jsonb,p_expected_version bigint,p_request_id uuid) RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path='' AS $$SELECT workspace_private.desk18_inventory_flow(p_school_id,p_payload,p_expected_version,p_request_id)$$;
ALTER FUNCTION public.ws_v1_inventory_flow(uuid,jsonb,bigint,uuid) OWNER TO ws_owner;
GRANT EXECUTE ON FUNCTION workspace_private.desk18_inventory_flow(uuid,jsonb,bigint,uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.ws_v1_inventory_flow(uuid,jsonb,bigint,uuid) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.ws_v1_inventory_flow(uuid,jsonb,bigint,uuid) TO authenticated;
-- Existing readers remain compatible; the new UI only exposes writes when this capability is confirmed.
CREATE OR REPLACE FUNCTION workspace_private.s07_get_inventory_context(p_school_id uuid,p_payload jsonb) RETURNS jsonb LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path='' AS $$SELECT workspace_private.s07_read(p_school_id,'context',p_payload)||'{"flow":true}'::jsonb$$;
COMMIT;
