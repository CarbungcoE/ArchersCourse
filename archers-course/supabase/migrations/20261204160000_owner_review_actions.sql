begin;

-- Expose only the Google avatar URL, never the underlying Auth metadata.
-- Demo authors are fictional and must not use their attribution account's photo.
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
  reviews.is_demo,
  case when reviews.is_demo then null else coalesce(
    nullif(btrim(authors.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(btrim(authors.raw_user_meta_data ->> 'picture'), '')
  ) end as author_avatar_url,
  case when not reviews.is_demo then reviews.user_id end as author_id
from public.reviews
join public.user_profiles on user_profiles.id = reviews.user_id
join public.courses on courses.id = reviews.course_id
join auth.users as authors on authors.id = reviews.user_id
left join public.review_votes on review_votes.review_id = reviews.id
group by reviews.id, user_profiles.id, courses.id, authors.id;

revoke all on public.review_catalog from anon, authenticated;
grant select on public.review_catalog to authenticated;

drop policy "Users delete their own reviews and administrators delete all" on public.reviews;
create policy "Authors and administrators delete reviews"
  on public.reviews for delete to authenticated
  using ((not is_demo and user_id = (select auth.uid())) or (select public.is_admin()));

commit;

