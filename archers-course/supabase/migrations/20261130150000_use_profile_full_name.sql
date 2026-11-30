-- Preserve existing accounts and review authors while moving to one profile name.
begin;

-- Also works when full_name was already added through the dashboard.
alter table public.user_profiles add column if not exists full_name text;

create or replace function public.profile_name_from_metadata(metadata jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    nullif(btrim(metadata ->> 'full_name'), ''),
    nullif(btrim(metadata ->> 'name'), ''),
    nullif(btrim(metadata ->> 'display_name'), ''),
    nullif(btrim(concat_ws(' ',
      coalesce(nullif(btrim(metadata ->> 'given_name'), ''),
        nullif(btrim(metadata ->> 'first_name'), ''), nullif(btrim(metadata ->> 'firstName'), '')),
      coalesce(nullif(btrim(metadata ->> 'family_name'), ''),
        nullif(btrim(metadata ->> 'last_name'), ''), nullif(btrim(metadata ->> 'lastName'), ''))
    )), '')
  );
$$;

revoke all on function public.profile_name_from_metadata(jsonb) from public, anon, authenticated;

create or replace function public.create_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  raw_year_level text := new.raw_user_meta_data ->> 'year_level';
begin
  insert into public.user_profiles (id, full_name, year_level, degree)
  values (
    new.id,
    public.profile_name_from_metadata(new.raw_user_meta_data),
    case when raw_year_level ~ '^[0-9]{1,9}$' then raw_year_level::integer end,
    left(new.raw_user_meta_data ->> 'degree', 50)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Repair missing profiles without replacing any existing profile details or roles.
insert into public.user_profiles (id, full_name, year_level, degree)
select
  users.id,
  public.profile_name_from_metadata(users.raw_user_meta_data),
  case when users.raw_user_meta_data ->> 'year_level' ~ '^[0-9]{1,9}$'
    then (users.raw_user_meta_data ->> 'year_level')::integer end,
  left(users.raw_user_meta_data ->> 'degree', 50)
from auth.users as users
on conflict (id) do nothing;

-- Preserve manually entered full names. JSON access to legacy columns also makes
-- this migration safe to rerun after those columns have been removed.
update public.user_profiles as profile
set full_name = coalesce(
  public.profile_name_from_metadata(users.raw_user_meta_data),
  nullif(btrim(concat_ws(' ',
    nullif(btrim(to_jsonb(profile) ->> 'first_name'), ''),
    nullif(btrim(to_jsonb(profile) ->> 'last_name'), '')
  )), '')
)
from auth.users as users
where profile.id = users.id
  and nullif(btrim(profile.full_name), '') is null;

-- Keep the existing view API, demo attribution, vote counts, and access controls.
create or replace view public.review_catalog
with (security_invoker = false)
as
select
  reviews.id,
  coalesce(
    nullif(btrim(reviews.demo_display_author), ''),
    nullif(btrim(user_profiles.full_name), ''),
    'Account'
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

-- RESTRICT is deliberate: unexpected dependencies abort and roll back the change.
alter table public.user_profiles drop column if exists first_name;
alter table public.user_profiles drop column if exists last_name;

commit;
