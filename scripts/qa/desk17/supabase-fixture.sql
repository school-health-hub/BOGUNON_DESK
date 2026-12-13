-- Independently authored transport fixture, NOT the private mobile schema/candidate.
-- Disposable local Supabase only. This does not certify the mobile bundle functions.
create schema desk17_private;
revoke all on schema desk17_private from public, anon, authenticated;
create table public.desk17_qa_items (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('event','task')), sync_version bigint not null default 1,
 payload jsonb not null,
 check (payload->>'title'=btrim(payload->>'title') and length(payload->>'title')>0),
 check (payload->>'memo' is null or (payload->>'memo'=btrim(payload->>'memo') and length(payload->>'memo')>0)),
 check (kind<>'task' or (payload ? 'category' and payload->>'category' in ('studentHealthScreening','additionalScreening','infectiousDisease','firstAid','medication','officialDocument','training','event','counseling','other'))),
 check (kind<>'task' or (payload ? 'status' and payload->>'status' in ('planned','inProgress','waitingForReply','needsCheck','completed','onHold')))
);
alter table public.desk17_qa_items enable row level security;
create policy owner_read on public.desk17_qa_items for select to authenticated using(user_id=auth.uid());
grant select on public.desk17_qa_items to authenticated;
revoke insert,update,delete on public.desk17_qa_items from anon,authenticated;
create table desk17_private.receipts(user_id uuid,operation_id uuid,request jsonb,result jsonb,primary key(user_id,operation_id));
create table desk17_private.deletions(user_id uuid,kind text,item_id uuid,primary key(user_id,kind,item_id));
create function public.work_item_sync_snapshot() returns jsonb language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=auth.uid();
begin
 if owner_id is null then raise exception 'UNAUTHORIZED';end if;
 return jsonb_build_object(
 'events',coalesce((select jsonb_agg(payload||jsonb_build_object('id',id,'user_id',user_id,'sync_version',sync_version)) from public.desk17_qa_items where user_id=owner_id and kind='event'),'[]'::jsonb),
 'tasks',coalesce((select jsonb_agg(payload||jsonb_build_object('id',id,'user_id',user_id,'sync_version',sync_version)) from public.desk17_qa_items where user_id=owner_id and kind='task'),'[]'::jsonb),
 'deletions',coalesce((select jsonb_agg(jsonb_build_object('kind',kind,'item_id',item_id)) from desk17_private.deletions where user_id=owner_id),'[]'::jsonb),
 'eventLinks','[]'::jsonb,'eventReminders','[]'::jsonb,'taskLinks','[]'::jsonb,'taskReminders','[]'::jsonb,'checklist','[]'::jsonb);
end $$;
create function public.mutate_work_item_sync(p_request jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=auth.uid(); op uuid:=(p_request->>'operationId')::uuid; k text:=p_request->>'kind';
 item uuid:=(p_request->>'id')::uuid; previous desk17_private.receipts; current public.desk17_qa_items; result jsonb;
begin
 if owner_id is null then raise exception 'UNAUTHORIZED';end if;
 perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
 select * into previous from desk17_private.receipts where user_id=owner_id and operation_id=op;
 if found then if previous.request<>p_request then raise exception 'SYNC_OPERATION_REUSED';end if;return previous.result;end if;
 if p_request->>'action'='create' then
  if item is not null or p_request ? 'expectedVersion' then raise exception 'SYNC_INVALID';end if;
  insert into public.desk17_qa_items(user_id,kind,payload) values(owner_id,k,
   (case when k='event' then '{"memo":null,"description":null,"location":null,"recurrence_frequency":null,"recurrence_source_id":null,"project_id":null,"practical_schedule_id":null,"event_type":"work","updated_at":"2026-12-13T00:00:00Z"}'::jsonb else '{"area":"healthWork","memo":null,"description":null,"follow_up_date":null,"estimated_minutes":null,"completed_at":null,"recurrence_frequency":null,"recurrence_source_id":null,"recurrence_date":null,"last_non_completed_status":"planned"}'::jsonb end)||(p_request->'values')) returning * into current;
 else
  if not (p_request ? 'expectedVersion') or (p_request->>'expectedVersion')::bigint<1 then raise exception 'SYNC_INVALID';end if;
  select * into current from public.desk17_qa_items where user_id=owner_id and id=item and kind=k for update;
  if not found or current.sync_version<>(p_request->>'expectedVersion')::bigint then raise exception 'SYNC_CONFLICT';end if;
  if p_request->>'action'='delete' then
   delete from public.desk17_qa_items where id=item;
   insert into desk17_private.deletions values(owner_id,k,item);
  elsif p_request->>'action'='update' then
   update public.desk17_qa_items set payload=payload||(p_request->'values'),sync_version=sync_version+1 where id=item returning * into current;
  else raise exception 'SYNC_INVALID';end if;
 end if;
 if p_request->>'action'='delete' then result:=jsonb_build_object('id',item,'deleted',true);
 else result:=current.payload||jsonb_build_object('id',current.id,'user_id',owner_id,'sync_version',current.sync_version);end if;
 insert into desk17_private.receipts values(owner_id,op,p_request,result);return result;
end $$;
revoke all on function public.work_item_sync_snapshot(),public.mutate_work_item_sync(jsonb) from public,anon;
grant execute on function public.work_item_sync_snapshot(),public.mutate_work_item_sync(jsonb) to authenticated;
notify pgrst,'reload schema';
