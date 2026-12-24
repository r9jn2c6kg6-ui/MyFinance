create schema if not exists myfinance_private;
revoke all on schema myfinance_private from public, anon, authenticated;
grant usage on schema myfinance_private to service_role;
create table myfinance_private.bank_config(user_id text primary key,sealed text not null,updated_at bigint not null);
create table myfinance_private.bank_pending(state text primary key,user_id text not null,bank text not null,country text not null,psu_type text not null,expires_at bigint not null);
create table myfinance_private.bank_session(user_id text not null,id text not null,sealed text not null,updated_at bigint not null,primary key(user_id,id));
create table myfinance_private.finance_archive_head(user_id text primary key,revision text not null,updated_at bigint not null,part_count integer not null check(part_count>=0));
create table myfinance_private.finance_archive_part(user_id text not null,revision text not null,part integer not null,sealed text not null,primary key(user_id,revision,part));
create table myfinance_private.settings(id integer primary key check(id=1),owner_email text not null,seal_key text not null,transfer_key text,cron_token text not null,migration_done boolean not null default false,cron_enabled boolean not null default false,import_summary jsonb);
revoke all on all tables in schema myfinance_private from public,anon,authenticated;
grant select,insert,update,delete on all tables in schema myfinance_private to service_role;
alter table myfinance_private.bank_config enable row level security;
alter table myfinance_private.bank_pending enable row level security;
alter table myfinance_private.bank_session enable row level security;
alter table myfinance_private.finance_archive_head enable row level security;
alter table myfinance_private.finance_archive_part enable row level security;
alter table myfinance_private.settings enable row level security;
-- Service-role-only transactional RPC; all SQL statements are fixed and parameters are cast explicitly.
create function public.mf_settings() returns jsonb language sql security invoker set search_path=myfinance_private,pg_catalog as $$ select to_jsonb(s) from settings s where id=1 $$;
revoke all on function public.mf_settings() from public,anon,authenticated;
grant execute on function public.mf_settings() to service_role;

create function public.mf_db(ops jsonb) returns jsonb language plpgsql security invoker set search_path=myfinance_private,pg_catalog as $$
declare op jsonb; p jsonb; rows jsonb; n bigint; result jsonb:='[]'; begin
if jsonb_typeof(ops) <> 'array' or jsonb_array_length(ops)>100 then raise exception 'invalid operations'; end if;
for op in select value from jsonb_array_elements(ops) loop p:=op->'params'; rows:='[]'; n:=0;
case op->>'sql'
when 'DELETE FROM bank_config WHERE user_id=?' then DELETE FROM bank_config WHERE user_id=(p->>0); get diagnostics n = row_count;
when 'DELETE FROM bank_pending WHERE state = ? AND user_id = ? AND expires_at > ? RETURNING bank, country, psu_type' then with q as (DELETE FROM bank_pending WHERE state = (p->>0) AND user_id = (p->>1) AND expires_at > (p->>2)::bigint RETURNING bank, country, psu_type) select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into rows from q; n:=jsonb_array_length(rows);
when 'DELETE FROM bank_pending WHERE user_id=?' then DELETE FROM bank_pending WHERE user_id=(p->>0); get diagnostics n = row_count;
when 'DELETE FROM bank_pending WHERE user_id=? AND expires_at <= ?' then DELETE FROM bank_pending WHERE user_id=(p->>0) AND expires_at <= (p->>1)::bigint; get diagnostics n = row_count;
when 'DELETE FROM bank_session WHERE user_id=? AND id=?' then DELETE FROM bank_session WHERE user_id=(p->>0) AND id=(p->>1); get diagnostics n = row_count;
when 'DELETE FROM finance_archive_part WHERE user_id=? AND revision<>? AND EXISTS (SELECT 1 FROM finance_archive_head WHERE user_id=? AND revision=?)' then DELETE FROM finance_archive_part WHERE user_id=(p->>0) AND revision<>(p->>1) AND EXISTS (SELECT 1 FROM finance_archive_head WHERE user_id=(p->>2) AND revision=(p->>3)); get diagnostics n = row_count;
when 'INSERT INTO bank_config (user_id,sealed,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET sealed=excluded.sealed,updated_at=excluded.updated_at' then INSERT INTO bank_config (user_id,sealed,updated_at) VALUES ((p->>0),(p->>1),(p->>2)::bigint) ON CONFLICT(user_id) DO UPDATE SET sealed=excluded.sealed,updated_at=excluded.updated_at; get diagnostics n = row_count;
when 'INSERT INTO bank_pending (state,user_id,bank,country,psu_type,expires_at) VALUES (?,?,?,?,?,?)' then INSERT INTO bank_pending (state,user_id,bank,country,psu_type,expires_at) VALUES ((p->>0),(p->>1),(p->>2),(p->>3),(p->>4),(p->>5)::bigint); get diagnostics n = row_count;
when 'INSERT INTO bank_session (user_id,id,sealed,updated_at) VALUES (?,?,?,?)' then INSERT INTO bank_session (user_id,id,sealed,updated_at) VALUES ((p->>0),(p->>1),(p->>2),(p->>3)::bigint); get diagnostics n = row_count;
when 'INSERT INTO finance_archive_part (user_id,revision,part,sealed) SELECT ?,?,?,? WHERE EXISTS (SELECT 1 FROM finance_archive_head WHERE user_id=? AND revision=?)' then INSERT INTO finance_archive_part (user_id,revision,part,sealed) SELECT (p->>0),(p->>1),(p->>2)::bigint,(p->>3) WHERE EXISTS (SELECT 1 FROM finance_archive_head WHERE user_id=(p->>4) AND revision=(p->>5)); get diagnostics n = row_count;
when 'INSERT OR IGNORE INTO finance_archive_head (user_id,revision,updated_at,part_count) VALUES (?,?,?,0)' then INSERT INTO finance_archive_head (user_id,revision,updated_at,part_count) VALUES ((p->>0),(p->>1),(p->>2)::bigint,0) ON CONFLICT (user_id) DO NOTHING; get diagnostics n = row_count;
when 'SELECT id,sealed FROM bank_session WHERE user_id = ? ORDER BY updated_at DESC LIMIT 50' then select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into rows from (SELECT id,sealed FROM bank_session WHERE user_id = (p->>0) ORDER BY updated_at DESC LIMIT 50) q; n:=jsonb_array_length(rows);
when 'SELECT part,sealed FROM finance_archive_part WHERE user_id=? AND revision=(SELECT revision FROM finance_archive_head WHERE user_id=?) ORDER BY part' then select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into rows from (SELECT part,sealed FROM finance_archive_part WHERE user_id=(p->>0) AND revision=(SELECT revision FROM finance_archive_head WHERE user_id=(p->>1)) ORDER BY part) q; n:=jsonb_array_length(rows);
when 'SELECT revision,updated_at,part_count FROM finance_archive_head WHERE user_id=?' then select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into rows from (SELECT revision,updated_at,part_count FROM finance_archive_head WHERE user_id=(p->>0) FOR SHARE) q; n:=jsonb_array_length(rows);
when 'SELECT sealed FROM bank_config WHERE user_id = ?' then select coalesce(jsonb_agg(to_jsonb(q)),'[]'::jsonb) into rows from (SELECT sealed FROM bank_config WHERE user_id = (p->>0)) q; n:=jsonb_array_length(rows);
when 'UPDATE finance_archive_head SET revision=?,updated_at=?,part_count=? WHERE user_id=? AND revision=?' then UPDATE finance_archive_head SET revision=(p->>0),updated_at=(p->>1)::bigint,part_count=(p->>2)::bigint WHERE user_id=(p->>3) AND revision=(p->>4); get diagnostics n = row_count;
else raise exception 'operation not allowed'; end case; result:=result||jsonb_build_array(jsonb_build_object('results',rows,'meta',jsonb_build_object('changes',n))); end loop; return result; end $$;
revoke all on function public.mf_db(jsonb) from public,anon,authenticated;
grant execute on function public.mf_db(jsonb) to service_role;
create function public.mf_import(payload jsonb) returns jsonb language plpgsql security invoker set search_path=myfinance_private,pg_catalog as $$
declare s settings%rowtype; owner constant text:='private-owner-v1'; item jsonb; i integer:=0; summary jsonb; begin
select * into s from settings where id=1 for update;
if not found then raise exception 'not configured'; end if;
if s.migration_done or exists(select 1 from finance_archive_head where part_count>0) then raise exception 'archive already exists'; end if;
if jsonb_array_length(payload->'parts')<1 or jsonb_array_length(payload->'parts')>50 or jsonb_array_length(payload->'sessions')>50 then raise exception 'invalid import'; end if;
insert into finance_archive_head values(owner,payload->>'revision',(payload->>'now')::bigint,jsonb_array_length(payload->'parts')) on conflict(user_id) do update set revision=excluded.revision,updated_at=excluded.updated_at,part_count=excluded.part_count;
for item in select value from jsonb_array_elements(payload->'parts') loop insert into finance_archive_part values(owner,payload->>'revision',i,item#>>'{}'); i:=i+1;end loop;
insert into bank_config values(owner,payload->>'config',(payload->>'now')::bigint);
for item in select value from jsonb_array_elements(payload->'sessions') loop insert into bank_session values(owner,item->>'id',item->>'sealed',(item->>'updated_at')::bigint);end loop;
summary:=jsonb_build_object('transactions',(payload->>'transactions')::integer,'contracts',(payload->>'contracts')::integer,'activeAccounts',(payload->>'activeAccounts')::integer);
update settings set migration_done=true,transfer_key=null,import_summary=summary where id=1;return summary; end $$;
revoke all on function public.mf_import(jsonb) from public,anon,authenticated;
grant execute on function public.mf_import(jsonb) to service_role;
