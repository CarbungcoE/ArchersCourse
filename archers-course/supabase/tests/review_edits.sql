-- Integration check for a disposable database with the application migrations.
begin;
create or replace function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable
as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;
grant usage on schema auth to authenticated;
insert into auth.users (id, email, raw_user_meta_data) values
('40000000-0000-4000-8000-000000000001','edit-author@dlsu.edu.ph','{}'),
('40000000-0000-4000-8000-000000000002','edit-reader@dlsu.edu.ph','{}');
insert into public.reviews (user_id, course_id, review_title, review_body, review_difficulty)
select '40000000-0000-4000-8000-000000000001', min(id), 'Edit test', 'Original body', 5 from public.courses;
set local role authenticated;
do $$
declare
  target bigint;
  author uuid := '40000000-0000-4000-8000-000000000001';
begin
  select id into strict target from public.reviews where user_id = author;
  perform set_config('request.jwt.claim.sub','40000000-0000-4000-8000-000000000002',true);
  perform public.set_review_vote(target,true);
  update public.reviews set review_body = 'Other reader' where id = target;
  if found then raise exception 'Non-author edited the review'; end if;
  perform set_config('request.jwt.claims','{"app_metadata":{"role":"admin"}}',true);
  update public.reviews set review_title = 'Admin edit' where id = target;
  if found then raise exception 'Admin edited another author'; end if;
  perform set_config('request.jwt.claims','{}',true);
  perform set_config('request.jwt.claim.sub',author::text,true);
  update public.reviews set review_title='Edited', review_body='Updated body',
    review_tags=array['#Updated'], review_difficulty=8 where id=target;
  if not exists (select 1 from public.review_catalog where id=target and review_title='Edited'
    and review_body='Updated body' and review_difficulty=8 and review_tags=array['#Updated'] and review_upvotes=1)
    then raise exception 'Updated review or vote missing'; end if;
  begin
    update public.reviews set course_id=course_id where id=target;
    raise exception 'Author can change course';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;
