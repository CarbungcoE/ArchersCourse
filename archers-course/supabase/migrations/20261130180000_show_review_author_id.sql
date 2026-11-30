begin;

-- year_level currently stores the user's ID/batch number (for example 123 or 124).
-- Keep demo labels and return the saved number for real authors.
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
  coalesce(
    reviews.demo_display_student_id,
    'ID ' || user_profiles.year_level::text,
    ''
  ) as student_id,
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

commit;

