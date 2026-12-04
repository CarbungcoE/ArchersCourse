-- Run against a disposable database with the app migrations applied.
begin;
create or replace function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function auth.jwt() returns jsonb language sql stable
as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;
grant usage on schema auth to authenticated;
insert into auth.users (id, email, raw_user_meta_data) values
('30000000-0000-4000-8000-000000000001','deletion-author@dlsu.edu.ph','{}'),
('30000000-0000-4000-8000-000000000002','deletion-admin@dlsu.edu.ph','{}');
insert into public.reviews (user_id, course_id, review_title, review_body, review_difficulty)
select '30000000-0000-4000-8000-000000000001', id, 'Deletion test', 'A course review', 5
from public.courses order by id limit 2;
set local role authenticated;
do $$
declare
  author uuid := '30000000-0000-4000-8000-000000000001';
  reader uuid := '30000000-0000-4000-8000-000000000002';
  own_target bigint;
  admin_target bigint;
begin
  perform set_config('request.jwt.claim.sub', reader::text, true);
  select min(id), max(id) into own_target, admin_target from public.review_catalog where author_id = author;
  if own_target is null or own_target = admin_target then raise exception 'Expected two authored reviews'; end if;
  delete from public.reviews where id = own_target;
  if found then raise exception 'Another reader deleted a review'; end if;
  perform public.set_review_vote(own_target, true);
  perform set_config('request.jwt.claim.sub', author::text, true);
  delete from public.reviews where id = own_target;
  if not found then raise exception 'Author deletion failed'; end if;
  perform set_config('request.jwt.claim.sub', reader::text, true);
  perform set_config('request.jwt.claims','{"app_metadata":{"role":"admin"}}',true);
  delete from public.reviews where id = admin_target;
  if not found then raise exception 'Admin deletion failed'; end if;
  if exists(select 1 from public.review_catalog where author_id = author) then
    raise exception 'Deleted reviews remain in My Reviews';
  end if;
end;
$$;
rollback;
