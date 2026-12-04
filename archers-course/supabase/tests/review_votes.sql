begin;
create or replace function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
insert into auth.users (id, email, raw_user_meta_data) values
('20000000-0000-4000-8000-000000000001','vote-author@dlsu.edu.ph','{}'),
('20000000-0000-4000-8000-000000000002','vote-user-b@dlsu.edu.ph','{}'),
('20000000-0000-4000-8000-000000000003','vote-user-c@dlsu.edu.ph','{}');
insert into public.reviews (user_id, course_id, review_title, review_body, review_difficulty)
select '20000000-0000-4000-8000-000000000001', min(id), 'Vote integration test', 'Testing saved votes', 5 from public.courses;
set local role authenticated;
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', true);
do $$
declare
  target bigint;
  demo bigint;
  baseline bigint;
  result record;
begin
  select id into strict target from public.reviews where review_title = 'Vote integration test';
  select * into result from public.set_review_vote(target, true);
  if result.upvotes <> 1 or not result.voted then raise exception 'First upvote failed'; end if;
  select * into result from public.set_review_vote(target, true);
  if result.upvotes <> 1 then raise exception 'Repeated upvote was counted twice'; end if;
  select * into result from public.get_review_vote_states(array[target]);
  if not result.voted or result.upvotes <> 1 then raise exception 'Reloaded vote state was lost'; end if;
  perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000003',true);
  select * into result from public.set_review_vote(target, true);
  if result.upvotes <> 2 then raise exception 'Second user vote failed'; end if;
  perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000002',true);
  select * into result from public.set_review_vote(target, false);
  if result.upvotes <> 1 or result.voted then raise exception 'Removing own vote failed'; end if;
  select * into result from public.set_review_vote(target, false);
  if result.upvotes <> 1 then raise exception 'Repeated removal changed count'; end if;
  perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000003',true);
  select * into result from public.get_review_vote_states(array[target]);
  if not result.voted then raise exception 'One user removed another user vote'; end if;
  select * into result from public.set_review_vote(target, false);
  if result.upvotes <> 0 then raise exception 'Final removal failed'; end if;
  if not exists (select 1 from public.review_catalog where id=target and review_upvotes=0) then raise exception 'Catalog count is stale'; end if;
  select id, demo_upvotes into demo, baseline from public.reviews where is_demo order by id limit 1;
  if demo is not null then
    select * into result from public.set_review_vote(demo,true);
    if result.upvotes <> baseline+1 then raise exception 'Demo baseline lost'; end if;
    select * into result from public.set_review_vote(demo,false);
    if result.upvotes <> baseline then raise exception 'Demo baseline not restored'; end if;
  end if;
  perform set_config('request.jwt.claim.sub','20000000-0000-4000-8000-000000000001',true);
  select * into result from public.get_review_vote_states(array[target]);
  if result.can_vote then raise exception 'Own review marked votable'; end if;
  begin
    perform public.set_review_vote(target,true);
    raise exception 'Self-vote unexpectedly accepted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub','',true);
  begin
    perform public.set_review_vote(target,true);
    raise exception 'Signed-out vote unexpectedly accepted';
  exception when insufficient_privilege then null;
  end;
  if has_function_privilege('anon','public.set_review_vote(bigint,boolean)','execute') then raise exception 'Anonymous RPC access enabled'; end if;
end;
$$;
rollback;
