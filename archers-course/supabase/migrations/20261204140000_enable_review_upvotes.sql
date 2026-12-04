begin;

create or replace function public.get_review_vote_states(p_review_ids bigint[])
returns table (review_id bigint, upvotes bigint, voted boolean, can_vote boolean)
language sql
security definer
set search_path = ''
as $$
  select r.id,
    (select count(*) from public.review_votes v where v.review_id = r.id) + r.demo_upvotes,
    exists (select 1 from public.review_votes v where v.review_id = r.id and v.user_id = auth.uid()),
    r.user_id <> auth.uid()
  from public.reviews r
  where r.id = any(p_review_ids) and auth.uid() is not null;
$$;

create or replace function public.set_review_vote(p_review_id bigint, p_upvoted boolean)
returns table (review_id bigint, upvotes bigint, voted boolean, can_vote boolean)
language plpgsql
security definer
set search_path = ''
as $$
declare
  voter uuid := auth.uid();
  author uuid;
begin
  if voter is null then
    raise exception 'Sign in to vote.' using errcode = '42501';
  end if;
  if p_upvoted is null then
    raise exception 'Specify the desired vote state.' using errcode = '22023';
  end if;
  -- Serialize vote changes on this review so the returned count includes the write.
  select r.user_id into author from public.reviews r where r.id = p_review_id for update;
  if not found then
    raise exception 'Review not found.' using errcode = 'P0002';
  end if;
  if p_upvoted and author = voter then
    raise exception 'You cannot upvote your own review.' using errcode = '42501';
  end if;
  if p_upvoted then
    insert into public.review_votes (review_id, user_id) values (p_review_id, voter)
    on conflict on constraint review_votes_pkey do nothing;
  else
    delete from public.review_votes v where v.review_id = p_review_id and v.user_id = voter;
  end if;
  return query select * from public.get_review_vote_states(array[p_review_id]);
end;
$$;

revoke all on function public.get_review_vote_states(bigint[]) from public, anon, authenticated;
revoke all on function public.set_review_vote(bigint, boolean) from public, anon, authenticated;
grant execute on function public.get_review_vote_states(bigint[]) to authenticated;
grant execute on function public.set_review_vote(bigint, boolean) to authenticated;

commit;
