begin;

drop policy "Users update their own reviews and administrators update all" on public.reviews;
create policy "Authors edit their own real reviews"
  on public.reviews for update to authenticated
  using (not is_demo and user_id = (select auth.uid()))
  with check (not is_demo and user_id = (select auth.uid()));

revoke update on public.reviews from public, anon, authenticated;
grant update (review_title, review_body, review_tags, review_difficulty)
  on public.reviews to authenticated;

commit;
