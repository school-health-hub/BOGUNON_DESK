-- DESK-16 / Cloud C handoff. REVIEW ONLY: do not apply to an operating DB.
-- Requires the SCHOOL WORKSPACE parent schemas, workspace_private.enter/member_role,
-- and receipt/idempotency contract. It deliberately does not alter H1 install-lock.
BEGIN;
DO $$BEGIN IF to_regclass('workspace_instructor.monthly_settlements')IS NOT NULL THEN RAISE EXCEPTION 'desk16_migration_already_applied';END IF;END$$;
CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

CREATE TABLE workspace_instructor.budget_periods(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), school_id uuid NOT NULL REFERENCES workspace.schools(id),
 start_date date NOT NULL, end_date date NOT NULL, total_budget numeric(14,2) NOT NULL CHECK(total_budget>=0),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(), CHECK(start_date<=end_date), UNIQUE(school_id,id));
CREATE TABLE workspace_instructor.instructors_v2(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), school_id uuid NOT NULL, budget_period_id uuid NOT NULL,
 name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 120), subject text NOT NULL CHECK(length(btrim(subject)) BETWEEN 1 AND 160),
 weekly_hours numeric(5,2) NOT NULL, hourly_rate numeric(12,2) NOT NULL, monthly_employer_insurance numeric(14,2) NOT NULL,
 monthly_hour_limit numeric(5,2) NOT NULL, weekly_hour_limit numeric(5,2) NOT NULL,
 contract_start date NOT NULL, contract_end date NOT NULL, created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 FOREIGN KEY(school_id,budget_period_id) REFERENCES workspace_instructor.budget_periods(school_id,id),
 UNIQUE(school_id,id),UNIQUE(school_id,id,budget_period_id), CHECK(contract_start<=contract_end),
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
 confirmed_at timestamptz NOT NULL DEFAULT clock_timestamp(),updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 wages_paid_on date,insurance_paid_on date,confirmed_by uuid NOT NULL DEFAULT auth.uid(),updated_by uuid NOT NULL DEFAULT auth.uid(),
 PRIMARY KEY(school_id,instructor_id,budget_period_id,settlement_month),
 FOREIGN KEY(school_id,instructor_id,budget_period_id) REFERENCES workspace_instructor.instructors_v2(school_id,id,budget_period_id) ON DELETE RESTRICT,
 CHECK(extract(day FROM settlement_month)=1),CHECK(wages_paid_on IS NULL OR wages>0),CHECK(insurance_paid_on IS NULL OR employer_insurance>0));
CREATE TABLE workspace_instructor.settlement_revisions(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,school_id uuid NOT NULL,actor_id uuid NOT NULL DEFAULT auth.uid(),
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
CREATE POLICY budget_school ON workspace_instructor.budget_periods TO ws_runtime USING(workspace_private.allowed(school_id)) WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY instructor_school ON workspace_instructor.instructors_v2 TO ws_runtime USING(workspace_private.allowed(school_id)) WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY log_school ON workspace_instructor.work_logs_v2 TO ws_runtime USING(workspace_private.allowed(school_id)) WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY settlement_school ON workspace_instructor.monthly_settlements TO ws_runtime USING(workspace_private.allowed(school_id)) WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));
CREATE POLICY revision_school ON workspace_instructor.settlement_revisions FOR SELECT TO ws_runtime USING(workspace_private.allowed(school_id));
CREATE POLICY revision_insert ON workspace_instructor.settlement_revisions FOR INSERT TO ws_owner WITH CHECK(workspace_private.member_role(school_id) IN('SCHOOL_ADMIN','HEALTH_TEACHER'));

CREATE FUNCTION workspace_instructor_private.audit_settlement_v2()RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$BEGIN
 IF workspace_private.member_role(old.school_id) NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER') THEN RAISE EXCEPTION 'access_denied';END IF;
 IF (old.hours,old.hourly_rate,old.wages,old.employer_insurance,old.wages_paid_on,old.insurance_paid_on,old.note)IS DISTINCT FROM(new.hours,new.hourly_rate,new.wages,new.employer_insurance,new.wages_paid_on,new.insurance_paid_on,new.note)THEN
  INSERT INTO workspace_instructor.settlement_revisions(school_id,previous_snapshot)VALUES(old.school_id,to_jsonb(old));new.updated_at:=clock_timestamp();new.updated_by:=auth.uid();
 END IF;RETURN new;END$$;
CREATE TRIGGER settlement_v2_audit BEFORE UPDATE ON workspace_instructor.monthly_settlements FOR EACH ROW EXECUTE FUNCTION workspace_instructor_private.audit_settlement_v2();
CREATE FUNCTION workspace_instructor_private.lock_settlement_period_v2()RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$BEGIN
 PERFORM 1 FROM workspace_instructor.instructors_v2 i JOIN workspace_instructor.budget_periods b ON(b.school_id,b.id)=(i.school_id,i.budget_period_id)
 WHERE i.school_id=new.school_id AND i.id=new.instructor_id AND b.id=new.budget_period_id
 AND new.settlement_month<=least(i.contract_end,b.end_date) AND new.settlement_month+interval '1 month'>greatest(i.contract_start,b.start_date) FOR SHARE OF i,b;
 IF NOT FOUND THEN RAISE EXCEPTION 'settlement_period_unavailable';END IF;RETURN new;END$$;
CREATE TRIGGER settlement_v2_period BEFORE INSERT ON workspace_instructor.monthly_settlements FOR EACH ROW EXECUTE FUNCTION workspace_instructor_private.lock_settlement_period_v2();

CREATE FUNCTION public.ws_v2_instructor_read(p_school_id uuid,p_month text,p_budget_period_id uuid DEFAULT NULL)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE role_name text;period_row workspace_instructor.budget_periods;active_row workspace_instructor.instructors_v2;version_value bigint;periods jsonb;instructors jsonb;logs jsonb;settlements jsonb;schedule jsonb;BEGIN
 PERFORM workspace_instructor_private.parent_open();PERFORM workspace_private.enter(p_school_id);role_name:=workspace_private.member_role(p_school_id);
 IF role_name NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER','HEALTH_ASSISTANT')OR p_month!~'^\d{4}-(0[1-9]|1[0-2])$'THEN RAISE EXCEPTION 'access_denied';END IF;
 SELECT version INTO version_value FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'startDate',start_date,'endDate',end_date,'totalBudget',total_budget)ORDER BY start_date,id),'[]')INTO periods FROM workspace_instructor.budget_periods WHERE school_id=p_school_id;
 SELECT * INTO period_row FROM workspace_instructor.budget_periods WHERE school_id=p_school_id AND(p_budget_period_id IS NULL OR id=p_budget_period_id)ORDER BY((p_month||'-01')::date BETWEEN start_date AND end_date)DESC,start_date DESC LIMIT 1;
 SELECT * INTO active_row FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND budget_period_id=period_row.id AND contract_start<(p_month||'-01')::date+interval '1 month'AND contract_end>=(p_month||'-01')::date ORDER BY contract_start DESC LIMIT 1;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',id,'budgetPeriodId',budget_period_id,'name',name,'subject',subject,'weeklyHours',weekly_hours,'hourlyRate',hourly_rate,'monthlyInsurance',monthly_employer_insurance,'monthlyHourLimit',monthly_hour_limit,'weeklyHourLimit',weekly_hour_limit,'totalBudget',period_row.total_budget,'operationStartDate',contract_start,'operationEndDate',contract_end)ORDER BY contract_start,id),'[]')INTO instructors FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND budget_period_id=period_row.id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'instructorId',l.instructor_id,'date',l.work_date,'startTime',to_char(l.start_time,'HH24:MI:SS'),'endTime',to_char(l.end_time,'HH24:MI:SS'),'note',l.note)ORDER BY l.work_date,l.start_time),'[]')INTO logs FROM workspace_instructor.work_logs_v2 l JOIN workspace_instructor.instructors_v2 i ON(i.school_id,i.id)=(l.school_id,l.instructor_id)WHERE l.school_id=p_school_id AND i.budget_period_id=period_row.id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('instructorId',instructor_id,'budgetPeriodId',budget_period_id,'month',to_char(settlement_month,'YYYY-MM'),'hours',hours,'hourlyRate',hourly_rate,'calculatedWages',calculated_wages,'wages',wages,'insurance',employer_insurance,'confirmedAt',confirmed_at,'updatedAt',updated_at,'wagesPaidOn',wages_paid_on,'insurancePaidOn',insurance_paid_on,'note',note)ORDER BY settlement_month,instructor_id),'[]')INTO settlements FROM workspace_instructor.monthly_settlements WHERE school_id=p_school_id AND budget_period_id=period_row.id;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',l.id,'date',l.work_date,'startTime',to_char(l.start_time,'HH24:MI:SS'),'endTime',to_char(l.end_time,'HH24:MI:SS'),'hours',0)ORDER BY l.work_date,l.start_time),'[]')INTO schedule FROM workspace_instructor.work_logs_v2 l JOIN workspace_instructor.instructors_v2 i ON(i.school_id,i.id)=(l.school_id,l.instructor_id)WHERE l.school_id=p_school_id AND i.budget_period_id=period_row.id AND to_char(l.work_date,'YYYY-MM')=p_month;
 RETURN jsonb_build_object('school',p_school_id,'month',p_month,'role',role_name,'version',coalesce(version_value,0),'name',coalesce(active_row.name,''),'schedule',schedule,
  'instructor',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')AND active_row.id IS NOT NULL THEN jsonb_build_object('id',active_row.id,'budgetPeriodId',active_row.budget_period_id,'name',active_row.name,'subject',active_row.subject,'weeklyHours',active_row.weekly_hours,'hourlyRate',active_row.hourly_rate,'monthlyInsurance',active_row.monthly_employer_insurance,'monthlyHourLimit',active_row.monthly_hour_limit,'weeklyHourLimit',active_row.weekly_hour_limit,'totalBudget',period_row.total_budget,'operationStartDate',active_row.contract_start,'operationEndDate',active_row.contract_end)ELSE NULL END,
  'instructors',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN instructors ELSE NULL END,'budgetPeriod',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')AND period_row.id IS NOT NULL THEN jsonb_build_object('id',period_row.id,'startDate',period_row.start_date,'endDate',period_row.end_date,'totalBudget',period_row.total_budget)ELSE NULL END,
  'budgetPeriods',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN periods ELSE NULL END,'settlements',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN settlements ELSE NULL END,'logs',CASE WHEN role_name IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN logs ELSE '[]'::jsonb END);END$$;
REVOKE ALL ON FUNCTION public.ws_v2_instructor_read(uuid,text,uuid)FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ws_v2_instructor_read(uuid,text,uuid)TO authenticated;

-- One transaction and one row/advisory lock make close+create all-or-nothing.
CREATE FUNCTION public.ws_v2_instructor_replace(p_school_id uuid,p_current uuid,p_end date,p_replacement jsonb,p_expected_version bigint,p_request_id uuid)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE current_row workspace_instructor.instructors_v2;new_id uuid;h jsonb;cached jsonb;result jsonb;BEGIN
 PERFORM workspace_instructor_private.parent_open();PERFORM workspace_private.enter(p_school_id);
 IF workspace_private.member_role(p_school_id)NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN RAISE EXCEPTION 'access_denied';END IF;
 h:=workspace_private.s03_hash(jsonb_build_array(p_current,p_end,p_replacement,p_expected_version));cached:=workspace_private.receipt(p_school_id,p_request_id,'instructor_replace_v2',h);IF cached IS NOT NULL THEN RETURN cached;END IF;
 PERFORM 1 FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id AND version=p_expected_version FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'conflict';END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_school_id::text||':'||p_current::text,0));
 SELECT * INTO STRICT current_row FROM workspace_instructor.instructors_v2 WHERE school_id=p_school_id AND id=p_current FOR UPDATE;
 IF p_end<current_row.contract_start OR (p_replacement->>'operationStartDate')::date<=p_end THEN RAISE EXCEPTION 'input_rejected';END IF;
 UPDATE workspace_instructor.instructors_v2 SET contract_end=p_end WHERE id=p_current;
 INSERT INTO workspace_instructor.instructors_v2(school_id,budget_period_id,name,subject,weekly_hours,hourly_rate,monthly_employer_insurance,monthly_hour_limit,weekly_hour_limit,contract_start,contract_end)
 VALUES(p_school_id,current_row.budget_period_id,p_replacement->>'name',p_replacement->>'subject',(p_replacement->>'weeklyHours')::numeric,(p_replacement->>'hourlyRate')::numeric,(p_replacement->>'monthlyInsurance')::numeric,(p_replacement->>'monthlyHourLimit')::numeric,(p_replacement->>'weeklyHourLimit')::numeric,(p_replacement->>'operationStartDate')::date,(p_replacement->>'operationEndDate')::date)RETURNING id INTO new_id;
 UPDATE workspace_instructor.instructor_schedules SET version=version+1,updated_at=clock_timestamp()WHERE school_id=p_school_id;
 result:=jsonb_build_object('instructorId',new_id,'budgetPeriodId',current_row.budget_period_id,'version',p_expected_version+1);RETURN workspace_private.finish(p_school_id,p_request_id,'instructor_replace_v2',h,result);END$$;
REVOKE ALL ON FUNCTION public.ws_v2_instructor_replace(uuid,uuid,date,jsonb,bigint,uuid)FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ws_v2_instructor_replace(uuid,uuid,date,jsonb,bigint,uuid)TO authenticated;

CREATE FUNCTION public.ws_v2_settlement_save(p_school_id uuid,p_value jsonb,p_expected_version bigint,p_request_id uuid)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE result workspace_instructor.monthly_settlements;h jsonb;cached jsonb;response jsonb;BEGIN
 PERFORM workspace_instructor_private.parent_open();PERFORM workspace_private.enter(p_school_id);
 IF workspace_private.member_role(p_school_id)NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN RAISE EXCEPTION 'access_denied';END IF;
 h:=workspace_private.s03_hash(jsonb_build_array(p_value,p_expected_version));cached:=workspace_private.receipt(p_school_id,p_request_id,'settlement_save_v2',h);IF cached IS NOT NULL THEN RETURN cached;END IF;
 PERFORM 1 FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id AND version=p_expected_version FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'conflict';END IF;
 IF p_value->>'month'!~'^\d{4}-(0[1-9]|1[0-2])$'THEN RAISE EXCEPTION 'input_rejected';END IF;
 IF (p_value->>'wagesPaidOn')::date>(clock_timestamp()AT TIME ZONE 'Asia/Seoul')::date OR (p_value->>'insurancePaidOn')::date>(clock_timestamp()AT TIME ZONE 'Asia/Seoul')::date THEN RAISE EXCEPTION 'future_payment';END IF;
 INSERT INTO workspace_instructor.monthly_settlements(school_id,instructor_id,budget_period_id,settlement_month,hours,hourly_rate,wages,employer_insurance,wages_paid_on,insurance_paid_on,note)
 VALUES(p_school_id,(p_value->>'instructorId')::uuid,(p_value->>'budgetPeriodId')::uuid,to_date(p_value->>'month','YYYY-MM'),(p_value->>'hours')::numeric,(p_value->>'hourlyRate')::numeric,(p_value->>'wages')::numeric,(p_value->>'insurance')::numeric,(p_value->>'wagesPaidOn')::date,(p_value->>'insurancePaidOn')::date,coalesce(p_value->>'note',''))
 ON CONFLICT(school_id,instructor_id,budget_period_id,settlement_month)DO UPDATE SET hours=excluded.hours,hourly_rate=excluded.hourly_rate,wages=excluded.wages,employer_insurance=excluded.employer_insurance,wages_paid_on=excluded.wages_paid_on,insurance_paid_on=excluded.insurance_paid_on,note=excluded.note
 RETURNING * INTO result;UPDATE workspace_instructor.instructor_schedules SET version=version+1,updated_at=clock_timestamp()WHERE school_id=p_school_id;response:=to_jsonb(result)||jsonb_build_object('version',p_expected_version+1);RETURN workspace_private.finish(p_school_id,p_request_id,'settlement_save_v2',h,response);END$$;
REVOKE ALL ON FUNCTION public.ws_v2_settlement_save(uuid,jsonb,bigint,uuid)FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ws_v2_settlement_save(uuid,jsonb,bigint,uuid)TO authenticated;

CREATE FUNCTION public.ws_v2_budget_correct(p_school_id uuid,p_period uuid,p_start date,p_end date,p_total numeric,p_confirm_outside boolean,p_expected_version bigint,p_request_id uuid)RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$DECLARE h jsonb;cached jsonb;result jsonb;BEGIN
 PERFORM workspace_instructor_private.parent_open();PERFORM workspace_private.enter(p_school_id);
 IF workspace_private.member_role(p_school_id)NOT IN('SCHOOL_ADMIN','HEALTH_TEACHER')THEN RAISE EXCEPTION 'access_denied';END IF;
 h:=workspace_private.s03_hash(jsonb_build_array(p_period,p_start,p_end,p_total,p_confirm_outside,p_expected_version));cached:=workspace_private.receipt(p_school_id,p_request_id,'budget_correct_v2',h);IF cached IS NOT NULL THEN RETURN cached;END IF;
 PERFORM 1 FROM workspace_instructor.instructor_schedules WHERE school_id=p_school_id AND version=p_expected_version FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'conflict';END IF;
 IF p_start>p_end OR p_total<0 THEN RAISE EXCEPTION 'input_rejected';END IF;
 IF NOT p_confirm_outside AND EXISTS(SELECT 1 FROM workspace_instructor.monthly_settlements WHERE school_id=p_school_id AND budget_period_id=p_period AND(settlement_month>p_end OR settlement_month+interval '1 month'<=p_start))THEN RAISE EXCEPTION 'outside_settlement_confirmation_required';END IF;
 UPDATE workspace_instructor.budget_periods SET start_date=p_start,end_date=p_end,total_budget=p_total WHERE school_id=p_school_id AND id=p_period;
 IF NOT FOUND THEN RAISE EXCEPTION 'not_found';END IF;UPDATE workspace_instructor.instructor_schedules SET version=version+1,updated_at=clock_timestamp()WHERE school_id=p_school_id;result:=jsonb_build_object('budgetPeriodId',p_period,'version',p_expected_version+1);RETURN workspace_private.finish(p_school_id,p_request_id,'budget_correct_v2',h,result);END$$;
REVOKE ALL ON FUNCTION public.ws_v2_budget_correct(uuid,uuid,date,date,numeric,boolean,bigint,uuid)FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ws_v2_budget_correct(uuid,uuid,date,date,numeric,boolean,bigint,uuid)TO authenticated;

-- Idempotent legacy projection: preserves old JSON, IDs, logs and values. No past
-- month is auto-confirmed and the old insurance value is only flagged for review.
INSERT INTO workspace_instructor.budget_periods(id,school_id,start_date,end_date,total_budget)
SELECT (settings->>'id')::uuid,school_id,(settings->>'operationStartDate')::date,(settings->>'operationEndDate')::date,(settings->>'totalBudget')::numeric
FROM workspace_instructor.instructor_schedules ON CONFLICT(id)DO NOTHING;
INSERT INTO workspace_instructor.instructors_v2(id,school_id,budget_period_id,name,subject,weekly_hours,hourly_rate,monthly_employer_insurance,monthly_hour_limit,weekly_hour_limit,contract_start,contract_end)
SELECT (settings->>'id')::uuid,school_id,(settings->>'id')::uuid,settings->>'name',settings->>'subject',(settings->>'weeklyHours')::numeric,(settings->>'hourlyRate')::numeric,(settings->>'monthlyInsurance')::numeric,(settings->>'monthlyHourLimit')::numeric,(settings->>'weeklyHourLimit')::numeric,(settings->>'operationStartDate')::date,(settings->>'operationEndDate')::date
FROM workspace_instructor.instructor_schedules ON CONFLICT(id)DO NOTHING;
INSERT INTO workspace_instructor.work_logs_v2(id,school_id,instructor_id,work_date,start_time,end_time,note)
SELECT (log->>'id')::uuid,s.school_id,(log->>'instructorId')::uuid,(log->>'date')::date,(log->>'startTime')::time,(log->>'endTime')::time,log->>'note'
FROM workspace_instructor.instructor_schedules s CROSS JOIN LATERAL jsonb_array_elements(s.logs)log ON CONFLICT(id)DO NOTHING;
COMMIT;
