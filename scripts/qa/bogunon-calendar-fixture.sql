-- Isolated synthetic PostgREST fixture derived from sungandi86-max/bogunon
-- 062fdb4337e481459b8d6800bbae8b9d9c9d4b5a public.events contract.
-- NEVER an operating Supabase migration or Auth replacement.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE authenticator LOGIN NOINHERIT PASSWORD :'authenticator_password';
GRANT anon, authenticated TO authenticator;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT nullif(current_setting('request.jwt.claims',true)::json->>'sub','')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
INSERT INTO auth.users VALUES ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
CREATE TABLE public.events(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES auth.users(id),
 title text NOT NULL,area text NOT NULL CHECK(area IN ('healthWork','schoolSchedule','exercise','personal','project')),
 start_date date NOT NULL,end_date date NOT NULL,is_all_day boolean NOT NULL DEFAULT true,
 start_time time,end_time time,location text,description text,memo text,
 created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),
 recurrence_frequency text,recurrence_source_id uuid,project_id uuid,practical_schedule_id uuid,event_type text,
 CHECK(end_date>=start_date)
);
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY events_select_own ON public.events FOR SELECT TO authenticated USING(auth.uid()=user_id);
CREATE POLICY events_insert_own ON public.events FOR INSERT TO authenticated WITH CHECK(auth.uid()=user_id);
CREATE POLICY events_update_own ON public.events FOR UPDATE TO authenticated USING(auth.uid()=user_id) WITH CHECK(auth.uid()=user_id);
CREATE POLICY events_delete_own ON public.events FOR DELETE TO authenticated USING(auth.uid()=user_id);
REVOKE ALL ON public.events FROM PUBLIC,anon;
GRANT USAGE ON SCHEMA public TO authenticated,anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.events TO authenticated;
CREATE FUNCTION public.set_event_updated_at() RETURNS trigger LANGUAGE plpgsql AS
$$ BEGIN NEW.updated_at=clock_timestamp(); RETURN NEW; END $$;
CREATE TRIGGER events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.set_event_updated_at();
