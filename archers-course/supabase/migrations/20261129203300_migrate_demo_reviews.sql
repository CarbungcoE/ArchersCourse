alter table public.courses
  add column if not exists course_type varchar(50) not null default 'General',
  add column if not exists is_demo boolean not null default false;

alter table public.reviews
  add column if not exists demo_key text,
  add column if not exists is_demo boolean not null default false,
  add column if not exists demo_display_author text,
  add column if not exists demo_display_student_id text,
  add column if not exists demo_upvotes integer not null default 0;

alter table public.reviews
  alter column review_body type text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'reviews_demo_metadata_check'
      and conrelid = 'public.reviews'::regclass
  ) then
    alter table public.reviews
      add constraint reviews_demo_metadata_check check (
        (not is_demo and demo_key is null and demo_display_author is null
          and demo_display_student_id is null and demo_upvotes = 0)
        or
        (is_demo and demo_key is not null and demo_display_author is not null
          and demo_display_student_id is not null)
      );
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'reviews_demo_upvotes_check'
      and conrelid = 'public.reviews'::regclass
  ) then
    alter table public.reviews
      add constraint reviews_demo_upvotes_check check (demo_upvotes >= 0);
  end if;
end;
$$;

create unique index if not exists reviews_demo_key_idx on public.reviews (demo_key);

drop view if exists public.review_catalog;

create or replace view public.course_catalog
with (security_invoker = true)
as
select
  courses.id,
  courses.college_id,
  colleges.college_name,
  courses.course_name,
  courses.course_code,
  courses.course_desc,
  courses.course_avg_difficulty,
  courses.course_rev_tot,
  courses.is_demo
from public.courses
join public.colleges on colleges.id = courses.college_id;

create view public.review_catalog
with (security_invoker = false)
as
select
  reviews.id,
  coalesce(
    reviews.demo_display_author,
    concat_ws(', ', user_profiles.last_name, user_profiles.first_name)
  ) as author_name,
  coalesce(reviews.demo_display_student_id, '') as student_id,
  reviews.course_id,
  courses.course_name,
  courses.course_type,
  reviews.review_title,
  reviews.review_body,
  reviews.review_date,
  reviews.review_tags,
  reviews.review_difficulty,
  count(review_votes.user_id)::integer + reviews.demo_upvotes as review_upvotes,
  reviews.is_demo
from public.reviews
join public.user_profiles on user_profiles.id = reviews.user_id
join public.courses on courses.id = reviews.course_id
left join public.review_votes on review_votes.review_id = reviews.id
group by reviews.id, user_profiles.id, courses.id;

revoke all on public.review_catalog from anon, authenticated;
grant select on public.review_catalog to authenticated;

create or replace function public.protect_demo_review_metadata()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.is_demo or new.demo_key is not null or new.demo_display_author is not null
      or new.demo_display_student_id is not null or new.demo_upvotes <> 0 then
      raise exception 'Only an administrator can create or change demo review metadata';
    end if;
  elsif new.is_demo is distinct from old.is_demo
    or new.demo_key is distinct from old.demo_key
    or new.demo_display_author is distinct from old.demo_display_author
    or new.demo_display_student_id is distinct from old.demo_display_student_id
    or new.demo_upvotes is distinct from old.demo_upvotes then
    raise exception 'Only an administrator can change demo review metadata';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_demo_review_metadata on public.reviews;
create trigger protect_demo_review_metadata
  before insert or update on public.reviews
  for each row execute function public.protect_demo_review_metadata();

revoke all on function public.protect_demo_review_metadata() from public, anon, authenticated;

do $$
declare
  matching_users integer;
begin
  select count(*) into matching_users
  from auth.users
  where lower(email) = 'earl_carbungco@dlsu.edu.ph';

  if matching_users <> 1 then
    raise exception 'Expected exactly one existing account for demo review attribution; found %',
      matching_users;
  end if;

  if not exists (
    select 1 from public.colleges
    where college_name = 'College of Computer Studies'
  ) then
    raise exception 'The catalog seed must run before the demo review seed';
  end if;
end;
$$;

insert into public.user_profiles (id)
select users.id
from auth.users as users
where lower(users.email) = 'earl_carbungco@dlsu.edu.ph'
on conflict (id) do nothing;

update public.courses
set is_demo = true
where course_code in ('CCICOMP', 'CCDSALG')
  and college_id = (
    select id from public.colleges where college_name = 'College of Computer Studies'
  );

insert into public.courses (
  college_id,
  course_name,
  course_code,
  course_type,
  is_demo
)
select
  colleges.id,
  seeds.course_name,
  seeds.course_code,
  seeds.course_type,
  true
from public.colleges
cross join (
  values
    ('Data Structures', 'DEMO-DATA-STRUCT', 'Computer Science - General'),
    ('Database Systems', 'DEMO-DATABASE', 'Computer Science - General'),
    ('Computer Networks', 'DEMO-NETWORKS', 'Computer Science - General'),
    ('Technical Writing', 'DEMO-WRITING', 'General Education'),
    ('Software Engineering', 'DEMO-SOFTWARE', 'Computer Science - General'),
    ('Human–Computer Interaction', 'DEMO-HCI', 'Computer Science - Elective')
) as seeds(course_name, course_code, course_type)
where colleges.college_name = 'College of Computer Studies'
on conflict (college_id, course_code) do update
set course_name = excluded.course_name,
    course_type = excluded.course_type,
    is_demo = true;

with demo_reviews (
  demo_key,
  course_code,
  review_title,
  review_body,
  review_date,
  review_tags,
  review_difficulty,
  demo_display_author,
  demo_display_student_id,
  demo_upvotes
) as (
  values
    (
      'data-structures', 'DEMO-DATA-STRUCT', 'Practice before the projects',
      'Tracing the data structures by hand helped me more than rereading the slides. The first machine project looks manageable until you have to handle all the edge cases, so budget a few evenings for testing. I started writing small test cases as soon as we covered each topic and kept them for the next project. The labs build on each other, and asking questions early made the later problem sets much easier to follow.',
      date '2026-01-01',
      array['#Prof-dependent', '#Hard_Pre-req', '#2_Hands-on', '#1_MP', '#Needed4Thesis'],
      9, 'LAST NAME, Firstname M.I', 'ID 12X', 1
    ),
    (
      'database-systems', 'DEMO-DATABASE', 'The labs made it click',
      'Try every SQL query on a small dataset before you submit the lab. Joins and aggregation were easier once I could predict the result by hand. The group project takes longer than the individual assignments because you have to agree on the schema first. We set aside time to check the constraints and it saved us a lot of rework toward the end of the term.',
      date '2026-01-01',
      array['#SQL', '#Hands-on', '#GroupProject'],
      7, 'DELA CRUZ, Mika A.', 'ID 124', 1
    ),
    (
      'computer-networks', 'DEMO-NETWORKS', 'Start the labs early',
      'The theory is manageable, but debugging a network setup can take most of a lab session. Keep a checklist for the commands you run and write down what changed when something starts working.',
      date '2025-12-19',
      array['#Lab-heavy', '#Hands-on', '#WeeklyQuizzes'],
      8, 'SANTOS, Alex R.', 'ID 123', 4
    ),
    (
      'technical-writing', 'DEMO-WRITING', 'Use the revision time',
      'The drafts are short. Bring a specific question to peer review and you will get much better feedback.',
      date '2025-12-12',
      array['#PeerReview', '#Writing-heavy'],
      4, 'REYES, Jamie L.', 'ID 125', 0
    ),
    (
      'software-engineering', 'DEMO-SOFTWARE', 'Keep the group project small',
      'Choose a project you can demonstrate in a few minutes. We spent the first sprint getting everyone set up and agreeing on what the app needed to do, which gave us time for meaningful testing later. Splitting work by feature helped us avoid lengthy handoffs. Make the demo part of your weekly check-in so the whole team knows what is ready and what still needs attention.',
      date '2025-12-08',
      array['#GroupProject', '#OneMajorProject', '#Documentation'],
      6, 'VILLANUEVA, Joaquin Sebastian M.', 'ID 124', 6
    ),
    (
      'human-computer-interaction', 'DEMO-HCI', 'Test the prototype with classmates',
      'A quick test with three classmates surfaced the biggest problems in our prototype. Start with a few tasks and ask people to think out loud while they try them.',
      date '2025-12-03',
      array['#Design', '#UserTesting', '#Hands-on'],
      5, 'GARCIA, Sam T.', 'ID 125', 2
    )
)
insert into public.reviews (
  user_id,
  course_id,
  review_title,
  review_body,
  review_date,
  review_tags,
  review_difficulty,
  demo_key,
  is_demo,
  demo_display_author,
  demo_display_student_id,
  demo_upvotes
)
select
  users.id,
  courses.id,
  demo_reviews.review_title,
  demo_reviews.review_body,
  demo_reviews.review_date,
  demo_reviews.review_tags,
  demo_reviews.review_difficulty,
  demo_reviews.demo_key,
  true,
  demo_reviews.demo_display_author,
  demo_reviews.demo_display_student_id,
  demo_reviews.demo_upvotes
from auth.users as users
cross join demo_reviews
join public.courses
  on courses.course_code = demo_reviews.course_code
  and courses.is_demo
join public.colleges
  on colleges.id = courses.college_id
  and colleges.college_name = 'College of Computer Studies'
where lower(users.email) = 'earl_carbungco@dlsu.edu.ph'
on conflict (demo_key) do update
set user_id = excluded.user_id,
    course_id = excluded.course_id,
    review_title = excluded.review_title,
    review_body = excluded.review_body,
    review_date = excluded.review_date,
    review_tags = excluded.review_tags,
    review_difficulty = excluded.review_difficulty,
    is_demo = excluded.is_demo,
    demo_display_author = excluded.demo_display_author,
    demo_display_student_id = excluded.demo_display_student_id,
    demo_upvotes = excluded.demo_upvotes;
