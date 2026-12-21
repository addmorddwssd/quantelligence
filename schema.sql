create schema q95;
revoke all on schema q95 from public, anon, authenticated;
create table q95.blocks(
 height integer primary key check(height between 0 and 10000),
 hash text not null unique, prev text, miner text, nonce text, sig text,
 created timestamptz not null default clock_timestamp()
);
alter table q95.blocks enable row level security;
revoke all on q95.blocks from public,anon,authenticated;
insert into q95.blocks(height,hash) values (0,'80149fb7a1281a9a1b66fca0c4f3c115d06db48d6ab4c36926bff6f1eb4be5de');
create function public.q95_view(start_at integer default null) returns jsonb language sql stable security definer set search_path='' as $$
 select jsonb_build_object('network','Q95-test-v1','limit',10000,'tip',to_jsonb(t),'wait',case when t.height=0 then 0 else greatest(0,ceil(extract(epoch from (t.created+interval '15 seconds'-now())))) end,
 'blocks',coalesce((select jsonb_agg(to_jsonb(b) order by b.height) from
 (select * from q95.blocks where height>=start_at order by height limit 100) b),'[]'::jsonb))
 from (select * from q95.blocks order by height desc limit 1) t
$$;
create function public.q95_submit(h integer, parent text, who text, n text, signature text) returns text language plpgsql security definer set search_path='' as $$
declare proof text; t q95.blocks%rowtype;
begin
 if h is null or h not between 1 and 10000 or coalesce(parent,'') !~ '^[0-9a-f]{64}$' or coalesce(who,'') !~ '^[0-9a-f]{64}$' or coalesce(n,'') !~ '^[0-9a-f]{16}$' or coalesce(signature,'') !~ '^[0-9a-f]{128}$' then return 'invalid'; end if;
 proof:=encode(sha256(convert_to('Q95-test-v1|'||h::text||'|'||parent||'|'||who||'|'||n,'UTF8')),'hex');
 if left(proof,5)<>'00000' then return 'invalid'; end if;
 select * into t from q95.blocks order by height desc limit 1;
 if t.height+1<>h or t.hash<>parent then return 'stale'; end if;
 if t.height>0 and clock_timestamp()<t.created+interval '15 seconds' then return 'wait'; end if;
 insert into q95.blocks(height,hash,prev,miner,nonce,sig) values(h,proof,parent,who,n,signature) on conflict do nothing;
 if not found then return 'stale'; end if;
 return 'accepted';
end $$;
revoke all on function public.q95_submit(integer,text,text,text,text),public.q95_view(integer) from public,anon,authenticated;
grant execute on function public.q95_submit(integer,text,text,text,text),public.q95_view(integer) to service_role;
notify pgrst,'reload schema';
