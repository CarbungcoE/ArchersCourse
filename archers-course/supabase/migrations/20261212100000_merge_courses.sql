begin;

alter table public.courses add column is_archived boolean not null default false;
alter table public.courses drop constraint courses_college_id_course_code_key;
create unique index courses_active_college_code_idx
  on public.courses (college_id, course_code) where not is_archived;

-- Keep archived course IDs and metadata available for provenance and integrations.
create policy "Archived courses are hidden"
  on public.courses as restrictive for select to authenticated using (not is_archived);

-- The 1–10 difficulty scale needs room for 10.00.
drop view public.course_catalog;
alter table public.courses alter column course_avg_difficulty type numeric(4, 2);
create view public.course_catalog with (security_invoker = true) as
select c.id, c.college_id, colleges.college_name, c.course_name, c.course_code,
       c.course_desc, c.course_avg_difficulty, c.course_rev_tot, c.is_demo
from public.courses c
join public.colleges on colleges.id = c.college_id
where not c.is_archived;
revoke all on public.course_catalog from public, anon, authenticated;
grant select on public.course_catalog to authenticated;

create table public.original_merged_courses (
  original_course_id bigint primary key references public.courses (id),
  merged_course_id bigint not null references public.courses (id),
  original_course_name varchar(50) not null,
  original_course_code varchar(20) not null,
  check (original_course_id <> merged_course_id)
);
create index original_merged_courses_destination_idx
  on public.original_merged_courses (merged_course_id);
alter table public.original_merged_courses enable row level security;
revoke all on public.original_merged_courses from public, anon, authenticated;
grant select on public.original_merged_courses to authenticated;
create policy "Authenticated users can view original courses"
  on public.original_merged_courses for select to authenticated using (true);

-- Inherited reviews can share an author. New reviews remain limited to one per author.
alter table public.reviews
  add column original_course_id bigint references public.courses (id);
drop index public.reviews_one_real_review_per_user_course_idx;
create unique index reviews_one_native_review_per_user_course_idx
  on public.reviews (user_id, course_id)
  where not is_demo and original_course_id is null;

create function public.validate_course_review_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.courses where id = new.course_id and not is_archived for key share;
  if not found then
    raise exception 'This course is no longer available' using errcode = '23503';
  end if;

  if auth.uid() is not null and (new.original_course_id is not null or (
    not new.is_demo and exists (
      select 1 from public.reviews
      where course_id = new.course_id and user_id = new.user_id
        and not is_demo and original_course_id is not null
    )
  )) then
    raise exception 'You have already reviewed this course' using errcode = '23505';
  end if;
  return new;
end;
$$;

create trigger validate_course_review_insert
  before insert on public.reviews
  for each row execute function public.validate_course_review_insert();
revoke all on function public.validate_course_review_insert() from public, anon, authenticated;

create function public.validate_active_prerequisites()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.courses where id = new.course_id and not is_archived for key share;
  if not found then
    raise exception 'This course is no longer available' using errcode = '23503';
  end if;
  perform 1 from public.courses where id = new.prereq_course_id and not is_archived for key share;
  if not found then
    raise exception 'The selected prerequisite is no longer available' using errcode = '23503';
  end if;
  return new;
end;
$$;

create trigger validate_active_prerequisites
  before insert or update on public.course_prerequisites
  for each row execute function public.validate_active_prerequisites();
revoke all on function public.validate_active_prerequisites() from public, anon, authenticated;

create function public.merge_courses(
  source_course_ids bigint[], merged_name text, merged_code text, merged_description text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  destination_id bigint;
  source_count integer;
  source_college_id bigint;
  source_colleges integer;
  merged_type text;
  all_demo boolean;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Only an administrator can merge courses' using errcode = '42501';
  end if;

  if coalesce(cardinality(source_course_ids), 0) < 2 or
     (select count(distinct id) from unnest(source_course_ids) as selected(id)) <> cardinality(source_course_ids) then
    raise exception 'Select at least two different courses';
  end if;

  merged_name := btrim(coalesce(merged_name, ''));
  merged_code := upper(btrim(coalesce(merged_code, '')));
  merged_description := btrim(coalesce(merged_description, ''));
  if char_length(merged_name) not between 1 and 50 or
     char_length(merged_code) not between 1 and 20 or
     char_length(merged_description) not between 1 and 250 then
    raise exception 'Enter a course title, code, and description within the field limits';
  end if;

  -- Serialize merges and wait for edits to reviews and prerequisite links before moving them.
  lock table public.reviews, public.course_prerequisites in share row exclusive mode;
  perform 1 from public.courses where id = any(source_course_ids) order by id for update;

  select count(*), min(college_id), count(distinct college_id),
    case when count(distinct course_type) = 1 then min(course_type) else 'General' end,
    bool_and(is_demo)
  into source_count, source_college_id, source_colleges, merged_type, all_demo
  from public.courses where id = any(source_course_ids) and not is_archived;

  if source_count <> cardinality(source_course_ids) then
    raise exception 'One or more selected courses are no longer available';
  end if;
  if source_colleges <> 1 then
    raise exception 'Only courses from the same college can be merged';
  end if;
  if exists (
    select 1 from public.courses where college_id = source_college_id
      and upper(course_code) = merged_code and not is_archived and id <> all(source_course_ids)
  ) then
    raise exception 'That course code is already in use in this college' using errcode = '23505';
  end if;

  update public.courses set is_archived = true where id = any(source_course_ids);
  insert into public.courses (college_id, course_name, course_code, course_desc, course_type, is_demo)
  values (source_college_id, merged_name, merged_code, merged_description, merged_type, all_demo)
  returning id into destination_id;

  update public.original_merged_courses
  set merged_course_id = destination_id where merged_course_id = any(source_course_ids);

  insert into public.original_merged_courses (
    original_course_id, merged_course_id, original_course_name, original_course_code
  )
  select id, destination_id, course_name, course_code
  from public.courses where id = any(source_course_ids);

  update public.reviews
  set original_course_id = coalesce(original_course_id, course_id), course_id = destination_id
  where course_id = any(source_course_ids);

  with moved_links as (
    delete from public.course_prerequisites
    where course_id = any(source_course_ids) or prereq_course_id = any(source_course_ids)
    returning
      case when course_id = any(source_course_ids) then destination_id else course_id end as course_id,
      case when prereq_course_id = any(source_course_ids) then destination_id else prereq_course_id end as prereq_course_id
  )
  insert into public.course_prerequisites (course_id, prereq_course_id)
  select course_id, prereq_course_id from moved_links where course_id <> prereq_course_id
  on conflict do nothing;

  return destination_id;
end;
$$;

revoke all on function public.merge_courses(bigint[], text, text, text) from public, anon, authenticated;
grant execute on function public.merge_courses(bigint[], text, text, text) to authenticated;

commit;
