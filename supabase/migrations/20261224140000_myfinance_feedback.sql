-- Separate, private encrypted feedback storage; no changes to bank archives.
create table myfinance_private.feedback_report (
 id uuid primary key,
 owner_id text not null,
 created_at timestamptz not null default now(),
 resolved boolean not null default false,
 sealed_meta text not null check(length(sealed_meta)<=20000),
 sealed_image text check(sealed_image is null or length(sealed_image)<=2400000)
);
alter table myfinance_private.feedback_report enable row level security;
revoke all on myfinance_private.feedback_report from public,anon,authenticated;
grant select,insert,update on myfinance_private.feedback_report to service_role;
create index feedback_owner_created_idx on myfinance_private.feedback_report(owner_id,created_at desc);
create or replace function public.mf_feedback(p_action text,p_id uuid default null,p_meta text default null,p_image text default null)
returns jsonb language plpgsql security invoker set search_path=myfinance_private,pg_catalog as $$
declare result jsonb; owner constant text:='private-owner-v1'; begin
 if p_action='create' then
  if p_id is null or p_meta is null or length(p_meta)>20000 or coalesce(length(p_image),0)>2400000 then raise exception 'invalid feedback'; end if;
  if (select count(*) from feedback_report where owner_id=owner)>=500 then raise exception 'feedback limit'; end if;
  insert into feedback_report(id,owner_id,sealed_meta,sealed_image) values(p_id,owner,p_meta,p_image) on conflict(id) do nothing;
  select jsonb_build_object('id',id,'created_at',created_at,'resolved',resolved) into result from feedback_report where owner_id=owner and id=p_id;
 elsif p_action='list' then
  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb) into result from
   (select id,created_at,resolved,sealed_meta,sealed_image is not null as has_image from feedback_report where owner_id=owner order by created_at desc limit 100) q;
 elsif p_action='detail' then
  select to_jsonb(q) into result from (select id,created_at,resolved,sealed_meta,sealed_image from feedback_report where owner_id=owner and id=p_id) q;
 elsif p_action='resolve' then
  update feedback_report set resolved=true where owner_id=owner and id=p_id returning jsonb_build_object('id',id,'resolved',resolved) into result;
 else raise exception 'unsupported action';end if;
 return result;
end $$;
revoke all on function public.mf_feedback(text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.mf_feedback(text,uuid,text,text) to service_role;
