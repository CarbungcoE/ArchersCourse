-- Run only against a disposable development database after all migrations.
-- Everything in this test transaction is rolled back.
begin;
create or replace function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;

insert into auth.users (id, email, raw_user_meta_data) values
('10000000-0000-4000-8000-000000000001', 'review-test-a@dlsu.edu.ph', '{"full_name":"Review Test A","year_level":124,"picture":"https://lh3.googleusercontent.com/test-avatar"}'),
('10000000-0000-4000-8000-000000000002', 'review-test-b@dlsu.edu.ph', '{"full_name":"Review Test B"}');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

do $$
declare
  selected_course bigint;
  saved_review bigint;
begin
  select id into strict selected_course from public.courses order by id limit 1;
  insert into public.reviews (user_id, course_id, review_title, review_body, review_difficulty)
  values (auth.uid(), selected_course, 'SQL integration test', repeat('a', 2048), 7)
  returning id into saved_review;
  if not exists (select 1 from public.review_catalog where id = saved_review and author_name = 'Review Test A' and student_id = 'ID 124' and author_avatar_url = 'https://lh3.googleusercontent.com/test-avatar' and char_length(review_body) = 2048 and not is_demo) then
    raise exception 'Saved review is missing from the catalog or has incorrect author/body';
  end if;
  begin
    insert into public.reviews (user_id, course_id, review_title, review_body, review_difficulty)
    values (auth.uid(), selected_course, 'Duplicate', 'Body', 5);
    raise exception 'Duplicate review unexpectedly accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.reviews set review_body = repeat('a', 2049) where id = saved_review;
    raise exception 'Overlong body unexpectedly accepted';
  exception when check_violation then null;
  end;
  begin
    update public.reviews set review_body = '  ' where id = saved_review;
    raise exception 'Blank body unexpectedly accepted';
  exception when check_violation then null;
  end;
  begin
    update public.reviews set review_title = '  ' where id = saved_review;
    raise exception 'Blank title unexpectedly accepted';
  exception when check_violation then null;
  end;
  begin
    update public.reviews set is_demo = true, demo_key = 'bypass-test', demo_display_author = 'Fake', demo_display_student_id = 'Fake' where id = saved_review;
    raise exception 'Demo-update bypass unexpectedly accepted';
  exception
    when insufficient_privilege then null;
    when raise_exception then
      if sqlerrm <> 'Only an administrator can change demo review metadata' then raise; end if;
  end;
  begin
    insert into public.reviews (user_id, course_id, review_title, review_body, review_difficulty, is_demo, demo_key, demo_display_author, demo_display_student_id)
    values (auth.uid(), selected_course, 'Fake demo', 'Body', 5, true, 'bypass-insert', 'Fake', 'Fake');
    raise exception 'Demo-insert bypass unexpectedly accepted';
  exception
    when insufficient_privilege then null;
    when raise_exception then
      if sqlerrm <> 'Only an administrator can create or change demo review metadata' then raise; end if;
  end;
  begin
    insert into public.reviews (user_id, course_id, review_title, review_body, review_difficulty)
    values ('10000000-0000-4000-8000-000000000002', selected_course, 'Impersonation', 'Body', 5);
    raise exception 'Writing for another account unexpectedly accepted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
  insert into public.reviews (user_id, course_id, review_title, review_body, review_difficulty)
  values (auth.uid(), selected_course, 'Another user', 'Different users can review the same course.', 5);
  if not exists (select 1 from public.courses where id = selected_course and course_rev_tot >= 2) then
    raise exception 'Course review totals were not refreshed';
  end if;
end;
$$;
rollback;
