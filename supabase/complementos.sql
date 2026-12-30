-- Isolated collaboration: assistants may see only tasks explicitly assigned to their account.
create table if not exists public.qv_shared_tasks (
 id uuid primary key default gen_random_uuid(),
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 assistant uuid not null references auth.users(id) on delete cascade,
 task text not null check (length(trim(task)) between 1 and 250),
 due_on date not null,
 notes text not null default '' check (length(notes)<=1000),
 done boolean not null default false,
 completion_note text not null default '' check (length(completion_note)<=1000),
 completed_at timestamptz,
 created_at timestamptz not null default now(),
 check (owner<>assistant)
);
alter table public.qv_shared_tasks enable row level security;
revoke all on public.qv_shared_tasks from public, anon, authenticated;
grant select, delete on public.qv_shared_tasks to authenticated;
grant insert (assistant,task,due_on,notes) on public.qv_shared_tasks to authenticated;
grant update (done,completion_note,completed_at) on public.qv_shared_tasks to authenticated;
create policy qv_task_read on public.qv_shared_tasks for select to authenticated using ((select auth.uid()) in (owner,assistant));
create policy qv_task_create on public.qv_shared_tasks for insert to authenticated with check ((select auth.uid())=owner and owner<>assistant);
create policy qv_task_finish on public.qv_shared_tasks for update to authenticated using ((select auth.uid()) in (owner,assistant)) with check ((select auth.uid()) in (owner,assistant));
create policy qv_task_revoke on public.qv_shared_tasks for delete to authenticated using ((select auth.uid())=owner);
create index qv_task_owner_date on public.qv_shared_tasks(owner,due_on);
create index qv_task_assistant_date on public.qv_shared_tasks(assistant,due_on);

-- Snapshot records privately; client may read/download only their own backup.
create table if not exists public.qv_daily_backups (
 usuario uuid not null references auth.users(id) on delete cascade,
 dia date not null,
 criado timestamptz not null default now(),
 quantidade integer not null check(quantidade>=0),
 snapshot jsonb not null,
 primary key(usuario,dia)
);
alter table public.qv_daily_backups enable row level security;
revoke all on public.qv_daily_backups from public, anon, authenticated;
grant select on public.qv_daily_backups to authenticated;
create policy qv_backup_read on public.qv_daily_backups for select to authenticated using ((select auth.uid())=usuario);

-- Existing records are not updated or deleted. First private snapshot plus nightly snapshots.
insert into public.qv_daily_backups(usuario,dia,quantidade,snapshot)
select r.usuario,(now() at time zone 'America/Sao_Paulo')::date,count(*)::integer,
 jsonb_build_object('registros',jsonb_agg(to_jsonb(r) order by r.id))
from public.registros r group by r.usuario
on conflict(usuario,dia) do nothing;
select cron.schedule('qv-daily-backup','0 6 * * *',$job$
insert into public.qv_daily_backups(usuario,dia,quantidade,snapshot)
select r.usuario,(now() at time zone 'America/Sao_Paulo')::date,count(*)::integer,
 jsonb_build_object('registros',jsonb_agg(to_jsonb(r) order by r.id))
from public.registros r group by r.usuario
on conflict(usuario,dia) do nothing;
-- Retain the most recent 30 calendar days of automatic snapshots; do not touch registros.
delete from public.qv_daily_backups where dia < (now() at time zone 'America/Sao_Paulo')::date-29;
$job$);

-- Atomic optimistic update: conflicting offline edits never overwrite server data.
create or replace function public.qv_edit_record_if_unchanged(p_id uuid,p_expected jsonb,p_dados jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare changed uuid;
begin
  update public.registros set dados=p_dados
  where id=p_id and (dados=p_expected or dados=p_dados)
    and modulo not in ('Incubação','Ovos','Berçário','Nascimento','Mortalidade','Ovoscopia','Berçário manejo','Manejo','Preferências de avisos')
  returning id into changed;
  return changed is not null;
end;
$$;
revoke all on function public.qv_edit_record_if_unchanged(uuid,jsonb,jsonb) from public,anon;
grant execute on function public.qv_edit_record_if_unchanged(uuid,jsonb,jsonb) to authenticated;
