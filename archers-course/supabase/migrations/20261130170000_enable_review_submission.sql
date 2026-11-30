begin;

-- Prevent writes while checking existing rows and adding the uniqueness guarantee.
lock table public.reviews in share row exclusive mode;

do $$
begin
  if exists (
    select 1 from public.reviews where not is_demo
    group by user_id, course_id having count(*) > 1
  ) then
    raise exception 'Duplicate real reviews exist. Resolve them before applying this migration; no reviews were deleted.';
  end if;
end;
$$;

-- The demo migration already widened review_body to text. Keep that type and
-- impose the requested limit without dropping dependent catalog views.
alter table public.reviews
  add constraint reviews_real_body_length_check
    check (is_demo or (char_length(btrim(review_body)) > 0 and char_length(review_body) <= 5000)),
  add constraint reviews_real_title_not_blank_check
    check (is_demo or char_length(btrim(review_title)) > 0);

-- Seeded display-only reviews are not reviews authored by their attribution account.
create unique index reviews_one_real_review_per_user_course_idx
  on public.reviews (user_id, course_id) where not is_demo;

-- A client cannot label a real review as demo data to bypass the unique index.
drop policy "Users create reviews for themselves" on public.reviews;
create policy "Users create reviews for themselves"
  on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and not is_demo);

drop policy "Users update their own reviews and administrators update all" on public.reviews;
create policy "Users update their own reviews and administrators update all"
  on public.reviews for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (
    (user_id = (select auth.uid()) or public.is_admin())
    and (not is_demo or public.is_admin())
  );

commit;
