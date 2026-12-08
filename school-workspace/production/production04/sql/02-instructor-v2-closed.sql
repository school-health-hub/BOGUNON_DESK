-- DESK15-PRODUCTION-04 independent cumulative addon candidate. Never run without approval.
BEGIN; SET LOCAL lock_timeout='5s';
SELECT pg_advisory_xact_lock(hashtextextended('bogunon:instructor:v2:install',0));
DO $$BEGIN
 IF current_user<>session_user OR current_user<>'postgres' OR (SELECT rolsuper FROM pg_roles WHERE rolname=current_user)
 OR current_setting('bogunon.desk16_plan',true)IS DISTINCT FROM 'REVIEW-CLOSED' THEN RAISE EXCEPTION 'explicit_closed_review_required';END IF;
 SET LOCAL ROLE ws_owner;
 IF NOT EXISTS(SELECT 1 FROM workspace_private.h3_release WHERE state='closed')OR NOT EXISTS(SELECT 1 FROM workspace_instructor_private.release WHERE state='closed')THEN RAISE EXCEPTION 'closed_parent_required';END IF;
 IF to_regclass('workspace_instructor.budget_periods')IS NOT NULL THEN RAISE EXCEPTION 'desk16_already_present_manual_review';END IF;RESET ROLE;
END$$;
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;
GRANT USAGE ON SCHEMA extensions TO ws_owner,ws_runtime;
GRANT CREATE ON SCHEMA public TO ws_runtime;
SET LOCAL ROLE ws_owner;
GRANT CREATE ON SCHEMA workspace_instructor_private TO ws_runtime;
CREATE TABLE workspace_instructor_private.v2_release(id boolean PRIMARY KEY DEFAULT true CHECK(id),state text NOT NULL CHECK(state IN('closed','active')),migration text NOT NULL,checksum text NOT NULL CHECK(checksum~'^[a-f0-9]{64}$'));
ALTER TABLE workspace_instructor_private.v2_release ENABLE ROW LEVEL SECURITY;ALTER TABLE workspace_instructor_private.v2_release FORCE ROW LEVEL SECURITY;
CREATE POLICY owner ON workspace_instructor_private.v2_release TO ws_owner USING(true)WITH CHECK(true);
CREATE POLICY runtime_read ON workspace_instructor_private.v2_release FOR SELECT TO ws_runtime USING(true);
INSERT INTO workspace_instructor_private.v2_release VALUES(true,'closed','DESK15-PRODUCTION-04:v2',current_setting('bogunon.desk16_checksum'));
GRANT SELECT ON workspace_instructor_private.v2_release TO ws_runtime;
CREATE TABLE workspace_instructor.budget_periods(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), school_id uuid NOT NULL REFERENCES workspace.schools(id),
 start_date date NOT NULL, end_date date NOT NULL, total_budget numeric(14,2) NOT NULL CHECK(total_budget>=0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(), CHECK(start_date<=end_date), UNIQUE(school_id,id));
CREATE TABLE workspace_instructor.instructors_v2(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), school_id uuid NOT NULL, budget_period_id uuid NOT NULL,
 name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 120), subject text NOT NULL CHECK(length(btrim(subject)) BETWEEN 1 AND 160),
 weekly_hours numeric(5,2) NOT NULL, hourly_rate numeric(12,2) NOT NULL, monthly_employer_insurance numeric(14,2) NOT NULL,
 monthly_hour_limit numeric(5,2) NOT NULL, weekly_hour_limit numeric(5,2) NOT NULL,
 legacy_insurance_review_required boolean NOT NULL DEFAULT false,contract_start date NOT NULL, contract_end date NOT NULL, created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(school_id,budget_period_id) REFERENCES workspace_instructor.budget_periods(school_id,id),
 UNIQUE(school_id,id),UNIQUE(school_id,id,budget_period_id), CHECK(contract_start<=contract_end), CHECK(weekly_hours>=0 AND weekly_hours<=168 AND hourly_rate>=0 AND hourly_rate<=9999999999.99 AND monthly_employer_insurance>=0 AND monthly_employer_insurance<=9999999999.99 AND monthly_hour_limit>0 AND monthly_hour_limit<=744 AND weekly_hour_limit>0 AND weekly_hour_limit<=168),
 EXCLUDE USING gist(budget_period_id extensions.gist_uuid_ops WITH =,daterange(contract_start,contract_end,'[]') WITH &&));
CREATE TABLE workspace_instructor.work_logs_v2(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), school_id uuid NOT NULL, instructor_id uuid NOT NULL,
 work_date date NOT NULL,start_time time NOT NULL,end_time time NOT NULL,note text CHECK(length(note)<=2000),
 FOREIGN KEY(school_id,instructor_id) REFERENCES workspace_instructor.instructors_v2(school_id,id), CHECK(start_time<end_time),
 UNIQUE(school_id,instructor_id,work_date,start_time,end_time));
CREATE TABLE workspace_instructor.monthly_settlements(
 school_id uuid NOT NULL, instructor_id uuid NOT NULL, budget_period_id uuid NOT NULL, settlement_month date NOT NULL,
 hours numeric(7,2) NOT NULL CHECK(hours BETWEEN 0 AND 744),hourly_rate numeric(12,2) NOT NULL CHECK(hourly_rate>=0),
 calculated_wages numeric(14,2) GENERATED ALWAYS AS(round(hours*hourly_rate,2)) STORED,
 wages numeric(14,2) NOT NULL CHECK(wages>=0),employer_insurance numeric(14,2) NOT NULL CHECK(employer_insurance>=0),
 total numeric(15,2) GENERATED ALWAYS AS(wages+employer_insurance) STORED,note text NOT NULL DEFAULT '' CHECK(length(note)<=2000),
 instructor_snapshot jsonb NOT NULL DEFAULT '{}',confirmed_at timestamptz NOT NULL DEFAULT clock_timestamp(),updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 wages_paid_on date,insurance_paid_on date,confirmed_by uuid NOT NULL DEFAULT workspace_private.request_uid(),updated_by uuid NOT NULL DEFAULT workspace_private.request_uid(),
 PRIMARY KEY(school_id,instructor_id,budget_period_id,settlement_month),
 FOREIGN KEY(school_id,instructor_id,budget_period_id) REFERENCES workspace_instructor.instructors_v2(school_id,id,budget_period_id) ON DELETE RESTRICT,
 CHECK(extract(day FROM settlement_month)=1),CHECK(wages_paid_on IS NULL OR wages>0),CHECK(insurance_paid_on IS NULL OR employer_insurance>0));
CREATE TABLE workspace_instructor.settlement_revisions(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,school_id uuid NOT NULL,actor_id uuid NOT NULL DEFAULT workspace_private.request_uid(),
 previous_snapshot jsonb NOT NULL,recorded_at timestamptz NOT NULL DEFAULT clock_timestamp());

ALTER TABLE workspace_instructor.budget_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.instructors_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.work_logs_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.monthly_settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.settlement_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.budget_periods FORCE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.instructors_v2 FORCE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.work_logs_v2 FORCE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.monthly_settlements FORCE ROW LEVEL SECURITY;
ALTER TABLE workspace_instructor.settlement_revisions FORCE ROW LEVEL SECURITY;
CREATE POLICY budget_school ON workspace_instructor.budget_periods TO ws_runtime USING(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER')) WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY instructor_school ON workspace_instructor.instructors_v2 TO ws_runtime USING(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER')) WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY log_school ON workspace_instructor.work_logs_v2 TO ws_runtime USING(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER')) WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY settlement_school ON workspace_instructor.monthly_settlements TO ws_runtime USING(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER')) WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY revision_school ON workspace_instructor.settlement_revisions FOR SELECT TO ws_runtime USING(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY revision_insert ON workspace_instructor.settlement_revisions FOR INSERT TO ws_runtime WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));

CREATE POLICY install_owner ON workspace_instructor.budget_periods TO ws_owner USING(true)WITH CHECK(true);
CREATE POLICY install_owner ON workspace_instructor.instructors_v2 TO ws_owner USING(true)WITH CHECK(true);
CREATE POLICY install_owner ON workspace_instructor.work_logs_v2 TO ws_owner USING(true)WITH CHECK(true);
CREATE POLICY install_owner ON workspace_instructor.monthly_settlements TO ws_owner USING(true)WITH CHECK(true);
CREATE POLICY install_owner ON workspace_instructor.settlement_revisions TO ws_owner USING(true)WITH CHECK(true);

CREATE TABLE workspace_instructor.instructor_accounts(
 school_id uuid NOT NULL,instructor_id uuid NOT NULL,membership_id uuid NOT NULL,epoch integer NOT NULL,
 PRIMARY KEY(school_id,instructor_id),FOREIGN KEY(school_id,instructor_id)REFERENCES workspace_instructor.instructors_v2(school_id,id),
 FOREIGN KEY(school_id,membership_id,epoch)REFERENCES workspace.membership_terms(school_id,membership_id,epoch));
CREATE INDEX instructor_account_member ON workspace_instructor.instructor_accounts(school_id,membership_id,epoch);
ALTER TABLE workspace_instructor.instructor_accounts ENABLE ROW LEVEL SECURITY;ALTER TABLE workspace_instructor.instructor_accounts FORCE ROW LEVEL SECURITY;
CREATE POLICY install_owner ON workspace_instructor.instructor_accounts TO ws_owner USING(true)WITH CHECK(true);
CREATE POLICY teacher ON workspace_instructor.instructor_accounts TO ws_runtime USING(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'))WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY self_read ON workspace_instructor.instructor_accounts FOR SELECT TO ws_runtime USING(workspace_private.allowed(school_id)AND EXISTS(SELECT 1 FROM workspace.school_memberships m WHERE m.school_id=instructor_accounts.school_id AND m.id=instructor_accounts.membership_id AND m.epoch=instructor_accounts.epoch AND m.actor_id=workspace_private.actor()));
GRANT SELECT,INSERT,UPDATE ON workspace_instructor.budget_periods,workspace_instructor.instructors_v2,workspace_instructor.monthly_settlements,workspace_instructor.instructor_accounts TO ws_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON workspace_instructor.work_logs_v2 TO ws_runtime;
GRANT SELECT,INSERT ON workspace_instructor.settlement_revisions TO ws_runtime;
GRANT USAGE,SELECT ON SEQUENCE workspace_instructor.settlement_revisions_id_seq TO ws_runtime;
CREATE POLICY log_self ON workspace_instructor.work_logs_v2 FOR SELECT TO ws_runtime USING(workspace_private.allowed(school_id)AND EXISTS(SELECT 1 FROM workspace_instructor.instructor_accounts b JOIN workspace.school_memberships m ON(m.school_id,m.id,m.epoch)=(b.school_id,b.membership_id,b.epoch)WHERE b.school_id=work_logs_v2.school_id AND b.instructor_id=work_logs_v2.instructor_id AND m.actor_id=workspace_private.actor()));
CREATE INDEX work_logs_period_date ON workspace_instructor.work_logs_v2(school_id,instructor_id,work_date);
SET LOCAL ROLE ws_runtime;
CREATE FUNCTION workspace_instructor_private.v2_open()RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path='' AS $$BEGIN
 PERFORM workspace_instructor_private.parent_open();IF NOT EXISTS(SELECT 1 FROM workspace_instructor_private.v2_release WHERE state='active')THEN RAISE EXCEPTION 'workspace_closed';END IF;
END$$;
CREATE FUNCTION workspace_instructor_private.audit_settlement_v2()RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$BEGIN
 IF workspace_private.member_role(old.school_id) NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER') THEN RAISE EXCEPTION 'access_denied';END IF;
 IF (old.hours,old.hourly_rate,old.wages,old.employer_insurance,old.wages_paid_on,old.insurance_paid_on,old.note)IS DISTINCT FROM(new.hours,new.hourly_rate,new.wages,new.employer_insurance,new.wages_paid_on,new.insurance_paid_on,new.note)THEN
  INSERT INTO workspace_instructor.settlement_revisions(school_id,previous_snapshot)VALUES(old.school_id,to_jsonb(old));new.updated_at:=clock_timestamp();new.updated_by:=workspace_private.request_uid();
 END IF;RETURN new;END$$;

CREATE FUNCTION workspace_instructor_private.lock_settlement_period_v2()RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$BEGIN
 PERFORM 1 FROM workspace_instructor.instructors_v2 i JOIN workspace_instructor.budget_periods b ON(b.school_id,b.id)=(i.school_id,i.budget_period_id)
 WHERE i.school_id=new.school_id AND i.id=new.instructor_id AND b.id=new.budget_period_id
 AND new.settlement_month<=least(i.contract_end,b.end_date) AND new.settlement_month+interval '1 month'>greatest(i.contract_start,b.start_date) FOR SHARE OF i,b;
 IF NOT FOUND THEN RAISE EXCEPTION 'settlement_period_unavailable';END IF;RETURN new;END$$;


CREATE FUNCTION public.ws_v2_instructor_read(p_school_id uuid,p_month text,p_budget_period_id uuid DEFAULT NULL)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE role_name text;period_row workspace_instructor.budget_periods;active_row workspace_instructor.instructors_v2;version_value bigint;periods jsonb;instructors jsonb;logs jsonb;settlements jsonb;schedule jsonb;BEGIN
 PERFORM workspace_instructor_private.v2_open();PERFORM workspace_private.enter(p_school_id);role_name:=workspace_private.member_role(p_school_id);
 IF role_name NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER','HEALTH_ASSISTANT')OR p_month IS NULL OR p_month!~'^\d{4}-(0[1-9]|1[0-2])$'THEN RAISE EXCEPTION 'access_denied';END IF;
 IF role_name='HEALTH_ASSISTANT' THEN
  IF p_budget_period_id IS NOT NULL THEN RAISE EXCEPTION 'access_denied';END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'date',l.work_date,'startTime',to_char(l.start_time,'HH24:MI:SS'),'endTime',to_char(l.end_time,'HH24:MI:SS'),'hours',0)ORDER BY l.work_date,l.start_time),'[]')INTO schedule
  FROM workspace_instructor.work_logs_v2 l WHERE l.school_id=p_school_id AND to_char(l.work_date,'YYYY-MM')=p_month;
  RETURN jsonb_build_object('school',p_school_id,'month',p_month,'role',role_name,'version',0,'name','','schedule',schedule,'instructor',NULL,'instructors',NULL,'budgetPeriod',NULL,'budgetPeriods',NULL,'settlements',NULL,'logs','[]'::jsonb);
 END IF;

 SELECT version INTO version_value FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'startDate',start_date,'endDate',end_date,'totalBudget',total_budget)ORDER BY start_date,id),'[]')INTO periods FROM workspace_instructor.budget_periods WHERE school_id=p_school_id;
 SELECT * INTO period_row FROM workspace_instructor.budget_periods WHERE school_id=p_school_id AND(p_budget_period_id IS NULL OR id=p_budget_period_id)ORDER BY((p_month||'-01')::date BETWEEN start_date AND end_date)DESC,start_date DESC LIMIT 1;
 IF p_budget_period_id IS NOT NULL AND period_row.id IS NULL THEN RAISE EXCEPTION 'not_found_or_denied';END IF;
 SELECT * INTO active_row FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND budget_period_id=period_row.id AND contract_start<(p_month||'-01')::date+interval '1 month'AND contract_end>=(p_month||'-01')::date ORDER BY contract_start DESC LIMIT 1;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'budgetPeriodId',budget_period_id,'name',name,'subject',subject,'weeklyHours',weekly_hours,'hourlyRate',hourly_rate,'monthlyInsurance',monthly_employer_insurance,'monthlyHourLimit',monthly_hour_limit,'weeklyHourLimit',weekly_hour_limit,'totalBudget',period_row.total_budget,'operationStartDate',contract_start,'operationEndDate',contract_end,'legacyInsuranceReviewRequired',legacy_insurance_review_required)ORDER BY contract_start,id),'[]')INTO instructors FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND budget_period_id=period_row.id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'instructorId',l.instructor_id,'date',l.work_date,'startTime',to_char(l.start_time,'HH24:MI:SS'),'endTime',to_char(l.end_time,'HH24:MI:SS'),'note',l.note)ORDER BY l.work_date,l.start_time),'[]')INTO logs FROM workspace_instructor.work_logs_v2 l JOIN workspace_instructor.instructors_v2 i ON(i.school_id,i.id)=(l.school_id,l.instructor_id)WHERE l.school_id=p_school_id AND i.budget_period_id=period_row.id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('instructorId',instructor_id,'budgetPeriodId',budget_period_id,'month',to_char(settlement_month,'YYYY-MM'),'hours',hours,'hourlyRate',hourly_rate,'calculatedWages',calculated_wages,'wages',wages,'insurance',employer_insurance,'confirmedAt',confirmed_at,'updatedAt',updated_at,'wagesPaidOn',wages_paid_on,'insurancePaidOn',insurance_paid_on,'note',note,'instructorName',instructor_snapshot->>'name')ORDER BY settlement_month,instructor_id),'[]')INTO settlements FROM workspace_instructor.monthly_settlements WHERE school_id=p_school_id AND budget_period_id=period_row.id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'date',l.work_date,'startTime',to_char(l.start_time,'HH24:MI:SS'),'endTime',to_char(l.end_time,'HH24:MI:SS'),'hours',0)ORDER BY l.work_date,l.start_time),'[]')INTO schedule FROM workspace_instructor.work_logs_v2 l JOIN workspace_instructor.instructors_v2 i ON(i.school_id,i.id)=(l.school_id,l.instructor_id)WHERE l.school_id=p_school_id AND i.budget_period_id=period_row.id AND to_char(l.work_date,'YYYY-MM')=p_month;
 RETURN jsonb_build_object('school',p_school_id,'month',p_month,'role',role_name,'version',coalesce(version_value,0),'name',coalesce(active_row.name,''),'schedule',schedule,
  'instructor',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')AND active_row.id IS NOT NULL THEN jsonb_build_object('id',active_row.id,'budgetPeriodId',active_row.budget_period_id,'name',active_row.name,'subject',active_row.subject,'weeklyHours',active_row.weekly_hours,'hourlyRate',active_row.hourly_rate,'monthlyInsurance',active_row.monthly_employer_insurance,'monthlyHourLimit',active_row.monthly_hour_limit,'weeklyHourLimit',active_row.weekly_hour_limit,'totalBudget',period_row.total_budget,'operationStartDate',active_row.contract_start,'operationEndDate',active_row.contract_end,'legacyInsuranceReviewRequired',active_row.legacy_insurance_review_required)ELSE NULL END,
  'instructors',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN instructors ELSE NULL END,'budgetPeriod',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')AND period_row.id IS NOT NULL THEN jsonb_build_object('id',period_row.id,'startDate',period_row.start_date,'endDate',period_row.end_date,'totalBudget',period_row.total_budget)ELSE NULL END,
  'budgetPeriods',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN periods ELSE NULL END,'settlements',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN settlements ELSE NULL END,'logs',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN logs ELSE '[]'::jsonb END);END$$;
REVOKE ALL ON FUNCTION public.ws_v2_instructor_read(uuid,text,uuid)FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ws_v2_instructor_read(uuid,text,uuid)TO ws_runtime;

-- One transaction and one row/advisory lock make close+create all-or-nothing.
CREATE FUNCTION public.ws_v2_instructor_replace(p_school_id uuid,p_current uuid,p_end date,p_replacement jsonb,p_expected_version bigint,p_request_id uuid)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE current_row workspace_instructor.instructors_v2;new_id uuid;h jsonb;cached jsonb;result jsonb;BEGIN
 PERFORM workspace_instructor_private.v2_open();PERFORM workspace_private.enter(p_school_id);
 IF workspace_private.member_role(p_school_id)NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN RAISE EXCEPTION 'access_denied';END IF;
 h:=workspace_private.s03_hash(jsonb_build_array(p_current,p_end,p_replacement,p_expected_version));cached:=workspace_private.receipt(p_school_id,p_request_id,'instructor_replace_v2',h);IF cached IS NOT NULL THEN RETURN cached;END IF;
 PERFORM 1 FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id AND version=p_expected_version FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'conflict';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_school_id::text||':'||p_current::text,0));
 SELECT * INTO STRICT current_row FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND id=p_current FOR UPDATE;
 IF p_end<current_row.contract_start OR (p_replacement->>'operationStartDate')::date<=p_end THEN RAISE EXCEPTION 'input_rejected';END IF;
 IF EXISTS(SELECT 1 FROM workspace_instructor.work_logs_v2 WHERE school_id=p_school_id AND instructor_id=p_current AND work_date>p_end)OR EXISTS(SELECT 1 FROM workspace_instructor.monthly_settlements WHERE school_id=p_school_id AND instructor_id=p_current AND settlement_month>p_end)THEN RAISE EXCEPTION 'existing_records_outside_contract';END IF;
 PERFORM workspace_instructor_private.instructor_validate(p_replacement||jsonb_build_object('id',gen_random_uuid(),'totalBudget',(SELECT total_budget FROM workspace_instructor.budget_periods WHERE school_id=p_school_id AND id=current_row.budget_period_id)),'[]');
 IF (p_replacement->>'operationEndDate')::date>(SELECT end_date FROM workspace_instructor.budget_periods WHERE school_id=p_school_id AND id=current_row.budget_period_id)THEN RAISE EXCEPTION 'outside_contract';END IF;
 UPDATE workspace_instructor.instructors_v2 SET contract_end=p_end WHERE id=p_current;
 INSERT INTO workspace_instructor.instructors_v2(school_id,budget_period_id,name,subject,weekly_hours,hourly_rate,monthly_employer_insurance,monthly_hour_limit,weekly_hour_limit,contract_start,contract_end)
 VALUES(p_school_id,current_row.budget_period_id,p_replacement->>'name',p_replacement->>'subject',(p_replacement->>'weeklyHours')::numeric,(p_replacement->>'hourlyRate')::numeric,(p_replacement->>'monthlyInsurance')::numeric,(p_replacement->>'monthlyHourLimit')::numeric,(p_replacement->>'weeklyHourLimit')::numeric,(p_replacement->>'operationStartDate')::date,(p_replacement->>'operationEndDate')::date)RETURNING id INTO new_id;
 UPDATE workspace_instructor.instructor_schedules SET version=version+1,updated_at=clock_timestamp()WHERE school_id=p_school_id;
 result:=jsonb_build_object('instructorId',new_id,'budgetPeriodId',current_row.budget_period_id,'version',p_expected_version+1);RETURN workspace_private.finish(p_school_id,p_request_id,'instructor_replace_v2',h,result);END$$;
REVOKE ALL ON FUNCTION public.ws_v2_instructor_replace(uuid,uuid,date,jsonb,bigint,uuid)FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ws_v2_instructor_replace(uuid,uuid,date,jsonb,bigint,uuid)TO ws_runtime;

CREATE FUNCTION public.ws_v2_settlement_save(p_school_id uuid,p_value jsonb,p_expected_version bigint,p_request_id uuid)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE result workspace_instructor.monthly_settlements;h jsonb;cached jsonb;response jsonb;BEGIN
 PERFORM workspace_instructor_private.v2_open();PERFORM workspace_private.enter(p_school_id);
 IF workspace_private.member_role(p_school_id)NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN RAISE EXCEPTION 'access_denied';END IF;
 h:=workspace_private.s03_hash(jsonb_build_array(p_value,p_expected_version));cached:=workspace_private.receipt(p_school_id,p_request_id,'settlement_save_v2',h);IF cached IS NOT NULL THEN RETURN cached;END IF;
 PERFORM 1 FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id AND version=p_expected_version FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'conflict';END IF;
 IF p_value IS NULL OR jsonb_typeof(p_value)<>'object' OR p_value-ARRAY['instructorId','budgetPeriodId','month','hours','hourlyRate','wages','insurance','wagesPaidOn','insurancePaidOn','note']<>'{}' OR EXISTS(SELECT 1 FROM unnest(ARRAY['hours','hourlyRate','wages','insurance'])k WHERE jsonb_typeof(p_value->k)IS DISTINCT FROM 'number' OR round((p_value->>k)::numeric,2)<>(p_value->>k)::numeric)THEN RAISE EXCEPTION 'input_rejected';END IF;
 IF p_value->>'month' IS NULL OR p_value->>'month'!~'^\d{4}-(0[1-9]|1[0-2])$'THEN RAISE EXCEPTION 'input_rejected';END IF;
 IF (p_value->>'wagesPaidOn')::date>(clock_timestamp()AT TIME ZONE 'Asia/Seoul')::date OR (p_value->>'insurancePaidOn')::date>(clock_timestamp()AT TIME ZONE 'Asia/Seoul')::date THEN RAISE EXCEPTION 'future_payment';END IF;
 INSERT INTO workspace_instructor.monthly_settlements(school_id,instructor_id,budget_period_id,settlement_month,hours,hourly_rate,wages,employer_insurance,wages_paid_on,insurance_paid_on,note,instructor_snapshot)
 VALUES(p_school_id,(p_value->>'instructorId')::uuid,(p_value->>'budgetPeriodId')::uuid,to_date(p_value->>'month','YYYY-MM'),(p_value->>'hours')::numeric,(p_value->>'hourlyRate')::numeric,(p_value->>'wages')::numeric,(p_value->>'insurance')::numeric,(p_value->>'wagesPaidOn')::date,(p_value->>'insurancePaidOn')::date,coalesce(p_value->>'note',''),(SELECT to_jsonb(i) FROM workspace_instructor.instructors_v2 i WHERE i.school_id=p_school_id AND i.id=(p_value->>'instructorId')::uuid))
 ON CONFLICT(school_id,instructor_id,budget_period_id,settlement_month)DO UPDATE SET hours=excluded.hours,hourly_rate=excluded.hourly_rate,wages=excluded.wages,employer_insurance=excluded.employer_insurance,wages_paid_on=excluded.wages_paid_on,insurance_paid_on=excluded.insurance_paid_on,note=excluded.note
 RETURNING * INTO result;UPDATE workspace_instructor.instructor_schedules SET version=version+1,updated_at=clock_timestamp()WHERE school_id=p_school_id;response:=to_jsonb(result)||jsonb_build_object('version',p_expected_version+1);RETURN workspace_private.finish(p_school_id,p_request_id,'settlement_save_v2',h,response);END$$;
REVOKE ALL ON FUNCTION public.ws_v2_settlement_save(uuid,jsonb,bigint,uuid)FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ws_v2_settlement_save(uuid,jsonb,bigint,uuid)TO ws_runtime;

CREATE FUNCTION public.ws_v2_budget_correct(p_school_id uuid,p_period uuid,p_start date,p_end date,p_total numeric,p_confirm_outside boolean,p_expected_version bigint,p_request_id uuid)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE h jsonb;cached jsonb;result jsonb;BEGIN
 PERFORM workspace_instructor_private.v2_open();PERFORM workspace_private.enter(p_school_id);
 IF workspace_private.member_role(p_school_id)NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN RAISE EXCEPTION 'access_denied';END IF;
 h:=workspace_private.s03_hash(jsonb_build_array(p_period,p_start,p_end,p_total,p_confirm_outside,p_expected_version));cached:=workspace_private.receipt(p_school_id,p_request_id,'budget_correct_v2',h);IF cached IS NOT NULL THEN RETURN cached;END IF;
 PERFORM 1 FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id AND version=p_expected_version FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'conflict';END IF;
 IF p_start>p_end OR p_total<0 THEN RAISE EXCEPTION 'input_rejected';END IF;
 IF NOT p_confirm_outside AND EXISTS(SELECT 1 FROM workspace_instructor.monthly_settlements WHERE school_id=p_school_id AND budget_period_id=p_period AND(settlement_month>p_end OR settlement_month+interval '1 month'<=p_start))THEN RAISE EXCEPTION 'outside_settlement_confirmation_required';END IF;
 UPDATE workspace_instructor.budget_periods SET start_date=p_start,end_date=p_end,total_budget=p_total WHERE school_id=p_school_id AND id=p_period;
 IF NOT FOUND THEN RAISE EXCEPTION 'not_found';END IF;UPDATE workspace_instructor.instructor_schedules SET version=version+1,updated_at=clock_timestamp()WHERE school_id=p_school_id;result:=jsonb_build_object('budgetPeriodId',p_period,'version',p_expected_version+1);RETURN workspace_private.finish(p_school_id,p_request_id,'budget_correct_v2',h,result);END$$;
REVOKE ALL ON FUNCTION public.ws_v2_budget_correct(uuid,uuid,date,date,numeric,boolean,bigint,uuid)FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ws_v2_budget_correct(uuid,uuid,date,date,numeric,boolean,bigint,uuid)TO ws_runtime;

-- All ordinary writes now use v2. The v1 entry is a compatibility route, not a JSON writer.
CREATE FUNCTION public.ws_v2_instructor_write(p_school_id uuid,p_kind text,p_payload jsonb,p_expected_version bigint,p_request_id uuid)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v bigint;h jsonb;cached jsonb;ident uuid;period uuid;st jsonb;row_value jsonb;old_record workspace_instructor.instructors_v2;budget workspace_instructor.budget_periods;log_record workspace_instructor.work_logs_v2;response jsonb;mid uuid;ep integer;
BEGIN
 PERFORM workspace_instructor_private.v2_open();PERFORM workspace_private.enter(p_school_id);
 IF workspace_private.member_role(p_school_id)NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN RAISE EXCEPTION 'access_denied';END IF;
 IF p_kind IS NULL OR p_kind NOT IN('settings','save','delete','import','link')OR p_payload IS NULL OR p_expected_version IS NULL OR p_expected_version<0 OR octet_length(p_payload::text)>1048576 THEN RAISE EXCEPTION 'input_rejected';END IF;
 h:=workspace_private.s03_hash(jsonb_build_array(p_kind,p_payload,p_expected_version));cached:=workspace_private.receipt(p_school_id,p_request_id,'instructor_write_v2',h);IF cached IS NOT NULL THEN RETURN cached;END IF;
 SELECT version INTO v FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id FOR UPDATE;
 IF coalesce(v,0)<>p_expected_version THEN RAISE EXCEPTION 'conflict';END IF;
 IF p_kind='settings' THEN
  IF jsonb_typeof(p_payload)<>'object' OR p_payload-ARRAY['id','budgetPeriodId','name','subject','weeklyHours','hourlyRate','monthlyInsurance','monthlyHourLimit','weeklyHourLimit','totalBudget','operationStartDate','operationEndDate']<>'{}' THEN RAISE EXCEPTION 'input_rejected';END IF;
  ident:=coalesce((p_payload->>'id')::uuid,gen_random_uuid());period:=(p_payload->>'budgetPeriodId')::uuid;
  st:=(p_payload-'budgetPeriodId')||jsonb_build_object('id',ident);
  PERFORM workspace_instructor_private.instructor_validate(st,'[]');
  IF period IS NULL THEN
   IF p_payload->>'id' IS NOT NULL THEN RAISE EXCEPTION 'input_rejected';END IF;
   period:=gen_random_uuid();
   INSERT INTO workspace_instructor.budget_periods(id,school_id,start_date,end_date,total_budget)VALUES(period,p_school_id,(st->>'operationStartDate')::date,(st->>'operationEndDate')::date,(st->>'totalBudget')::numeric);
  END IF;
  SELECT * INTO STRICT budget FROM workspace_instructor.budget_periods WHERE school_id=p_school_id AND id=period;
  IF (st->>'operationStartDate')::date<budget.start_date OR (st->>'operationEndDate')::date>budget.end_date OR (st->>'totalBudget')::numeric<>budget.total_budget THEN RAISE EXCEPTION 'budget_correct_required';END IF;
  IF p_payload->>'id' IS NOT NULL THEN
   SELECT * INTO STRICT old_record FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND id=ident AND budget_period_id=period;
   IF EXISTS(SELECT 1 FROM workspace_instructor.work_logs_v2 WHERE school_id=p_school_id AND instructor_id=ident AND work_date NOT BETWEEN(st->>'operationStartDate')::date AND(st->>'operationEndDate')::date)
   OR EXISTS(SELECT 1 FROM workspace_instructor.monthly_settlements WHERE school_id=p_school_id AND instructor_id=ident AND(settlement_month>(st->>'operationEndDate')::date OR settlement_month+interval '1 month'<=(st->>'operationStartDate')::date))THEN RAISE EXCEPTION 'existing_records_outside_contract';END IF;
   UPDATE workspace_instructor.instructors_v2 SET name=st->>'name',subject=st->>'subject',weekly_hours=(st->>'weeklyHours')::numeric,hourly_rate=(st->>'hourlyRate')::numeric,monthly_employer_insurance=(st->>'monthlyInsurance')::numeric,monthly_hour_limit=(st->>'monthlyHourLimit')::numeric,weekly_hour_limit=(st->>'weeklyHourLimit')::numeric,contract_start=(st->>'operationStartDate')::date,contract_end=(st->>'operationEndDate')::date WHERE school_id=p_school_id AND id=ident;
  ELSE
   INSERT INTO workspace_instructor.instructors_v2(id,school_id,budget_period_id,name,subject,weekly_hours,hourly_rate,monthly_employer_insurance,monthly_hour_limit,weekly_hour_limit,contract_start,contract_end)
   VALUES(ident,p_school_id,period,st->>'name',st->>'subject',(st->>'weeklyHours')::numeric,(st->>'hourlyRate')::numeric,(st->>'monthlyInsurance')::numeric,(st->>'monthlyHourLimit')::numeric,(st->>'weeklyHourLimit')::numeric,(st->>'operationStartDate')::date,(st->>'operationEndDate')::date);
  END IF;
 ELSIF p_kind='link' THEN
  IF p_payload-ARRAY['instructorId','memberCode']<>'{}'OR jsonb_typeof(p_payload->'memberCode')<>'string' THEN RAISE EXCEPTION 'input_rejected';END IF;
  ident:=(p_payload->>'instructorId')::uuid;
  PERFORM 1 FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND id=ident;IF NOT FOUND THEN RAISE EXCEPTION 'not_found_or_denied';END IF;
  SELECT id,epoch INTO STRICT mid,ep FROM workspace.school_memberships WHERE school_id=p_school_id AND member_code=p_payload->>'memberCode'AND role='HEALTH_ASSISTANT'AND status='active'AND valid_from<=statement_timestamp()AND(valid_until IS NULL OR valid_until>statement_timestamp());
  INSERT INTO workspace_instructor.instructor_accounts VALUES(p_school_id,ident,mid,ep)ON CONFLICT(school_id,instructor_id)DO UPDATE SET membership_id=excluded.membership_id,epoch=excluded.epoch;
 ELSE
  IF v IS NULL THEN RAISE EXCEPTION 'input_rejected';END IF;
  IF p_kind='delete' THEN
   IF p_payload-'id'<>'{}'THEN RAISE EXCEPTION 'input_rejected';END IF;
   DELETE FROM workspace_instructor.work_logs_v2 WHERE school_id=p_school_id AND id=(p_payload->>'id')::uuid RETURNING * INTO log_record;
   IF NOT FOUND THEN RAISE EXCEPTION 'not_found_or_denied';END IF;
  ELSE
   IF p_kind='import'AND(jsonb_typeof(p_payload)<>'array'OR jsonb_array_length(p_payload)>1000)THEN RAISE EXCEPTION 'input_rejected';END IF;
   FOR row_value IN SELECT value FROM jsonb_array_elements(CASE WHEN p_kind='save' THEN jsonb_build_array(p_payload)ELSE p_payload END)LOOP
    ident:=(row_value->>'instructorId')::uuid;
    SELECT * INTO STRICT old_record FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND id=ident;
    SELECT * INTO STRICT budget FROM workspace_instructor.budget_periods WHERE school_id=p_school_id AND id=old_record.budget_period_id;
    st:=jsonb_build_object('id',old_record.id,'name',old_record.name,'subject',old_record.subject,'weeklyHours',old_record.weekly_hours,'hourlyRate',old_record.hourly_rate,'monthlyInsurance',old_record.monthly_employer_insurance,'monthlyHourLimit',old_record.monthly_hour_limit,'weeklyHourLimit',old_record.weekly_hour_limit,'totalBudget',budget.total_budget,'operationStartDate',old_record.contract_start,'operationEndDate',old_record.contract_end);
    IF row_value-ARRAY['id','instructorId','date','startTime','endTime','note']<>'{}'OR(p_kind='import'AND row_value?'id')THEN RAISE EXCEPTION 'input_rejected';END IF;
    PERFORM workspace_instructor_private.instructor_validate(st,jsonb_build_array(row_value||jsonb_build_object('id',coalesce(row_value->>'id',gen_random_uuid()::text))));
    IF (row_value->>'date')::date NOT BETWEEN old_record.contract_start AND old_record.contract_end THEN RAISE EXCEPTION 'outside_contract';END IF;
    IF row_value->>'id' IS NOT NULL THEN
     UPDATE workspace_instructor.work_logs_v2 SET instructor_id=ident,work_date=(row_value->>'date')::date,start_time=(row_value->>'startTime')::time,end_time=(row_value->>'endTime')::time,note=row_value->>'note'WHERE school_id=p_school_id AND id=(row_value->>'id')::uuid;
     IF NOT FOUND THEN RAISE EXCEPTION 'not_found_or_denied';END IF;
    ELSE
     INSERT INTO workspace_instructor.work_logs_v2(school_id,instructor_id,work_date,start_time,end_time,note)VALUES(p_school_id,ident,(row_value->>'date')::date,(row_value->>'startTime')::time,(row_value->>'endTime')::time,row_value->>'note');
    END IF;
   END LOOP;
  END IF;
 END IF;
 -- Legacy JSON remains an immutable archive; only its school version/anchor advances.
 IF v IS NULL THEN
  INSERT INTO workspace_instructor.instructor_schedules(school_id,settings,logs,version)VALUES(p_school_id,st,'[]',1);
 ELSE UPDATE workspace_instructor.instructor_schedules SET version=v+1,updated_at=clock_timestamp()WHERE school_id=p_school_id;END IF;
 response:=jsonb_build_object('version',coalesce(v,0)+1,'instructorId',ident,'budgetPeriodId',period);
 RETURN workspace_private.finish(p_school_id,p_request_id,'instructor_write_v2',h,response);
END$$;
CREATE FUNCTION public.ws_v2_settlement_history(p_school_id uuid,p_instructor_id uuid)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE result jsonb;BEGIN
 PERFORM workspace_instructor_private.v2_open();PERFORM workspace_private.enter(p_school_id);
 IF workspace_private.member_role(p_school_id)NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN RAISE EXCEPTION 'access_denied';END IF;
 SELECT coalesce(jsonb_agg(to_jsonb(r)ORDER BY id),'[]')INTO result FROM workspace_instructor.settlement_revisions r WHERE school_id=p_school_id AND(previous_snapshot->>'instructor_id')::uuid=p_instructor_id;RETURN result;
END$$;
-- Retire both legacy direct-private paths. Compatibility calls route to the same v2 source.
CREATE OR REPLACE FUNCTION workspace_instructor_private.instructor_write(s uuid,k text,payload jsonb,ev bigint,r uuid)RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$SELECT public.ws_v2_instructor_write(s,k,payload,ev,r)$$;
CREATE OR REPLACE FUNCTION workspace_instructor_private.instructor_read(s uuid,m text)RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$SELECT public.ws_v2_instructor_read(s,m,NULL)$$;
GRANT EXECUTE ON FUNCTION workspace_instructor_private.instructor_validate(jsonb,jsonb)TO ws_owner;
RESET ROLE;
SET LOCAL ROLE ws_owner;
CREATE TRIGGER settlement_v2_audit BEFORE UPDATE ON workspace_instructor.monthly_settlements FOR EACH ROW EXECUTE FUNCTION workspace_instructor_private.audit_settlement_v2();
CREATE TRIGGER settlement_v2_period BEFORE INSERT ON workspace_instructor.monthly_settlements FOR EACH ROW EXECUTE FUNCTION workspace_instructor_private.lock_settlement_period_v2();
CREATE POLICY desk16_projection ON workspace_instructor.instructor_schedules FOR SELECT TO ws_owner USING(true);
-- Projection runs while CLOSED via installer-only owner policies. No RPC activation or auto-confirmation.
DO $$DECLARE x record;l jsonb;st jsonb;BEGIN
 FOR x IN SELECT * FROM workspace_instructor.instructor_schedules LOOP
  st:=x.settings;
  PERFORM workspace_instructor_private.instructor_validate(st,x.logs);
  INSERT INTO workspace_instructor.budget_periods(id,school_id,start_date,end_date,total_budget)VALUES((st->>'id')::uuid,x.school_id,(st->>'operationStartDate')::date,(st->>'operationEndDate')::date,(st->>'totalBudget')::numeric);
  INSERT INTO workspace_instructor.instructors_v2(id,school_id,budget_period_id,name,subject,weekly_hours,hourly_rate,monthly_employer_insurance,monthly_hour_limit,weekly_hour_limit,contract_start,contract_end)
  VALUES((st->>'id')::uuid,x.school_id,(st->>'id')::uuid,st->>'name',st->>'subject',(st->>'weeklyHours')::numeric,(st->>'hourlyRate')::numeric,(st->>'monthlyInsurance')::numeric,(st->>'monthlyHourLimit')::numeric,(st->>'weeklyHourLimit')::numeric,(st->>'operationStartDate')::date,(st->>'operationEndDate')::date);
  UPDATE workspace_instructor.instructors_v2 SET legacy_insurance_review_required=true WHERE school_id=x.school_id AND id=(st->>'id')::uuid;
  FOR l IN SELECT value FROM jsonb_array_elements(x.logs)LOOP
   INSERT INTO workspace_instructor.work_logs_v2(id,school_id,instructor_id,work_date,start_time,end_time,note)VALUES((l->>'id')::uuid,x.school_id,(l->>'instructorId')::uuid,(l->>'date')::date,(l->>'startTime')::time,(l->>'endTime')::time,l->>'note');
  END LOOP;
 END LOOP;
END$$;
DROP POLICY desk16_projection ON workspace_instructor.instructor_schedules;
-- Grant only after an explicit approved activation; install never exposes any new public RPC.
RESET ROLE;
DO $$DECLARE x record;BEGIN
 FOR x IN SELECT p.oid::regprocedure sig,pg_get_userbyid(p.proowner)owner FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='workspace_instructor_private'OR(n.nspname='public'AND p.proname IN('ws_v1_instructor_read','ws_v1_instructor_write','ws_v2_instructor_read','ws_v2_instructor_write','ws_v2_instructor_replace','ws_v2_settlement_save','ws_v2_budget_correct','ws_v2_settlement_history'))LOOP
  EXECUTE format('SET LOCAL ROLE %I',x.owner);
  EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated,service_role',x.sig);RESET ROLE;
 END LOOP;
END$$;
SET LOCAL ROLE ws_owner;REVOKE CREATE ON SCHEMA workspace_instructor_private FROM ws_runtime;RESET ROLE;REVOKE CREATE ON SCHEMA public FROM ws_runtime;SET LOCAL ROLE ws_runtime;REVOKE EXECUTE ON FUNCTION workspace_instructor_private.instructor_validate(jsonb,jsonb)FROM ws_owner;RESET ROLE;
COMMIT;
