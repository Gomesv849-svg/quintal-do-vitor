-- Source of truth: incubacao/Ovos.qvResultado, or purchased/legacy Berçário record.
-- All operations obey existing registros RLS; no duplicated birth/death rows.
create or replace function public.qv_bercario_action(p_id uuid, p_event uuid, p_action text, p_count integer, p_day date, p_note text, p_expected integer)
returns void language plpgsql security invoker set search_path = '' as $$
declare r public.registros%rowtype; d jsonb; o jsonb; events jsonb; transferred int; alive int; is_hatch boolean; birth text; previous int; i int;
begin
 if auth.uid() is null then raise exception 'Sessão inválida'; end if;
 if p_event is null or p_count is null or p_count < 1 or p_count > 10000 or p_day is null or p_day > (now() at time zone 'America/Sao_Paulo')::date or p_action not in ('obito','transferencia') then raise exception 'Dados inválidos'; end if;
 select * into r from public.registros where id=p_id and usuario=auth.uid() and modulo in ('Incubação','Ovos','Berçário') for update;
 if not found then raise exception 'Grupo não encontrado'; end if;
 d:=r.dados; o:=d->'qvResultado'; events:=coalesce(d->'qvBerEventos','[]'::jsonb);
 if exists(select 1 from jsonb_array_elements(events) e where e->>'id'=p_event::text) then return; end if;
 is_hatch:=r.modulo in ('Incubação','Ovos'); transferred:=coalesce((d->>'qvTransferidos')::int,0);
 if is_hatch then
   if o is null then raise exception 'Registre o resultado da incubação antes'; end if;
   alive:=coalesce((o->>'vivos')::int,0)-transferred; birth:=o->>'nascimento';
 else
   alive:=coalesce((nullif(d->>'Vivos',''))::int,0)-transferred; birth:=coalesce(nullif(d->>'Nascimento',''),d->>'Data');
 end if;
 if p_expected is distinct from alive then raise exception 'O saldo mudou. Atualize a tela e tente novamente'; end if;
 if p_count>alive then raise exception 'Quantidade maior que o saldo de filhotes'; end if;
 if birth ~ '^\d{4}-\d{2}-\d{2}$' and p_day < birth::date then raise exception 'Data anterior ao nascimento ou entrada'; end if;
 if p_action='obito' then
   if is_hatch then
     o:=o || jsonb_build_object('vivos',(o->>'vivos')::int-p_count,'pos',coalesce((o->>'pos')::int,0)+p_count,'obito',greatest(coalesce(nullif(o->>'obito',''),p_day::text),p_day::text),'atualizado',(now() at time zone 'America/Sao_Paulo')::date);
     d:=jsonb_set(d,'{qvResultado}',o);
   else
     d:=d || jsonb_build_object('Vivos',(d->>'Vivos')::int-p_count,'qvObitos',coalesce((d->>'qvObitos')::int,0)+p_count);
   end if;
 else
   d:=d || jsonb_build_object('qvTransferidos',transferred+p_count);
   for i in 1..p_count loop
     insert into public.registros(usuario,modulo,dados) values(auth.uid(),'Aves',jsonb_build_object(
       'Código','BER-'||left(p_event::text,8)||'-'||i,'Espécie',coalesce(d->>'Espécie','Outra'),'Raça',coalesce(d->>'Raça',''),
       'Sexo','Indefinido','Situação','Ativa','Chegada',p_day,'Nascimento',case when is_hatch then coalesce(birth,'') else coalesce(d->>'Nascimento','') end,
       'Origem',case when is_hatch then 'Incubação' else coalesce(d->>'Origem','Berçário') end,'qvBercarioId',p_id,'Observações',coalesce(p_note,'')));
   end loop;
 end if;
 d:=d || jsonb_build_object('qvBerEventos',events||jsonb_build_array(jsonb_build_object('id',p_event,'tipo',p_action,'quantidade',p_count,'data',p_day,'nota',coalesce(p_note,''))));
 update public.registros set dados=d where id=r.id;
end $$;
revoke execute on function public.qv_bercario_action(uuid,uuid,text,integer,date,text,integer) from public, anon;
grant execute on function public.qv_bercario_action(uuid,uuid,text,integer,date,text,integer) to authenticated;

create or replace function public.qv_save_incubation_outcome(p_id uuid,p_expected jsonb,p_outcome jsonb,p_closed boolean)
returns void language plpgsql security invoker set search_path = '' as $$
declare r public.registros%rowtype; n int:=0; k text; v int; total int;
begin
 if auth.uid() is null then raise exception 'Sessão inválida'; end if;
 select * into r from public.registros where id=p_id and usuario=auth.uid() and modulo in ('Incubação','Ovos') for update;
 if not found then raise exception 'Incubação não encontrada'; end if;
 if r.dados->'qvResultado' is distinct from p_expected then raise exception 'Resultado alterado em outra tela. Atualize e tente novamente'; end if;
 total:=coalesce((r.dados->>'Quantidade')::int,0);
 foreach k in array array['vivos','pos','embriao','inferteis','perdas','desconhecidos'] loop
   v:=(p_outcome->>k)::int; if v is null or v<0 then raise exception 'Quantidade inválida'; end if; n:=n+v;
 end loop;
 if n>total or (p_closed and n<>total) then raise exception 'Quantidade incompatível com o lote'; end if;
 if (p_outcome->>'vivos')::int<coalesce((r.dados->>'qvTransferidos')::int,0) then raise exception 'O resultado não pode ter menos sobreviventes que os já transferidos'; end if;
 if (p_outcome->>'pos')::int < coalesce((select sum((e->>'quantidade')::int) from jsonb_array_elements(coalesce(r.dados->'qvBerEventos','[]'::jsonb)) e where e->>'tipo'='obito'),0) then raise exception 'O resultado não pode apagar óbitos registrados no berçário'; end if;
 update public.registros set dados=dados||jsonb_build_object('qvResultado',p_outcome,'qvEncerrada',p_closed) where id=p_id;
end $$;
revoke execute on function public.qv_save_incubation_outcome(uuid,jsonb,jsonb,boolean) from public, anon;
grant execute on function public.qv_save_incubation_outcome(uuid,jsonb,jsonb,boolean) to authenticated;

-- Edit descriptive fields without overwriting counts or concurrent events.
create or replace function public.qv_bercario_edit(p_id uuid,p_patch jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare patch jsonb;
begin
 if auth.uid() is null then raise exception 'Sessão inválida'; end if;
 select coalesce(jsonb_object_agg(key,value),'{}'::jsonb) into patch from jsonb_each(p_patch) where key in ('Espécie','Raça','Data','Nascimento','Idade aproximada','Fornecedor','Valor','Peso','Observações');
 update public.registros set dados=dados||patch where id=p_id and usuario=auth.uid() and modulo='Berçário';
 if not found then raise exception 'Grupo não encontrado'; end if;
end $$;
revoke execute on function public.qv_bercario_edit(uuid,jsonb) from public, anon;
grant execute on function public.qv_bercario_edit(uuid,jsonb) to authenticated;
