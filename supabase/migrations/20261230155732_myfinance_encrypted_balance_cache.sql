create table if not exists myfinance_private.bank_balance_cache (
 user_id text not null, account_id uuid not null, sealed text, fetched_at bigint not null default 0,
 attempted_at bigint not null default 0, retry_at bigint not null default 0, primary key(user_id,account_id)
);
alter table myfinance_private.bank_balance_cache enable row level security;
revoke all on myfinance_private.bank_balance_cache from public,anon,authenticated;
grant select,insert,update,delete on myfinance_private.bank_balance_cache to service_role;
create or replace function public.mf_balance_cache(p_action text,p_user text,p_account uuid default null,p_sealed text default null,p_now bigint default 0,p_retry bigint default 0) returns jsonb
language plpgsql security invoker set search_path=myfinance_private,pg_catalog as $$
declare n bigint; result jsonb; begin
 if p_user is null or length(p_user)>128 then raise exception 'invalid owner'; end if;
 case p_action
 when 'list' then select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) into result from (select account_id,sealed,fetched_at,attempted_at,retry_at from bank_balance_cache where user_id=p_user) c; return result;
 when 'claim' then
  insert into bank_balance_cache(user_id,account_id,attempted_at) values(p_user,p_account,p_now)
  on conflict(user_id,account_id) do update set attempted_at=excluded.attempted_at where bank_balance_cache.retry_at<=p_now and bank_balance_cache.attempted_at<=p_now-60000;
  get diagnostics n=row_count; return jsonb_build_object('claimed',n=1);
 when 'save' then
  if p_sealed is null or length(p_sealed)>10000 then raise exception 'invalid balance'; end if;
  update bank_balance_cache set sealed=p_sealed,fetched_at=p_now,retry_at=0 where user_id=p_user and account_id=p_account and fetched_at<=p_now; return jsonb_build_object('ok',true);
 when 'rate' then update bank_balance_cache set retry_at=greatest(retry_at,p_retry) where user_id=p_user and account_id=p_account; return jsonb_build_object('ok',true);
 when 'delete' then delete from bank_balance_cache where user_id=p_user and account_id=p_account; return jsonb_build_object('ok',true);
 else raise exception 'invalid action'; end case;
end $$;
revoke all on function public.mf_balance_cache(text,text,uuid,text,bigint,bigint) from public,anon,authenticated;
grant execute on function public.mf_balance_cache(text,text,uuid,text,bigint,bigint) to service_role;
