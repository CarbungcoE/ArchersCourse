create policy "Users update their own pending course requests"
  on public.course_requests for update to authenticated
  using (user_id = (select auth.uid()) and approval_status = 'Pending')
  with check (user_id = (select auth.uid()) and approval_status = 'Pending');

drop function public.review_course_request(bigint, boolean);

create function public.review_course_request(
  request_id bigint,
  approve boolean,
  prerequisite_course_ids bigint[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  request public.course_requests;
  added_course_id bigint;
begin
  if not public.is_admin() then
    raise exception 'Only an administrator can review course requests'
      using errcode = '42501';
  end if;

  select * into request
  from public.course_requests
  where id = request_id
  for update;

  if not found then
    raise exception 'Course request not found' using errcode = 'P0002';
  end if;

  if request.approval_status <> 'Pending' then
    raise exception 'This request has already been reviewed';
  end if;

  if approve then
    if exists (
      select 1 from public.courses
      where college_id = request.college_id
        and lower(course_code) = lower(request.course_code)
    ) then
      raise exception '% already exists in this college', request.course_code;
    end if;

    if exists (
      select 1
      from unnest(coalesce(prerequisite_course_ids, array[]::bigint[])) as selected(id)
      left join public.courses on courses.id = selected.id
      where selected.id is null or courses.id is null
    ) then
      raise exception 'One or more selected prerequisite courses do not exist';
    end if;

    if exists (
      select selected.id
      from unnest(coalesce(prerequisite_course_ids, array[]::bigint[])) as selected(id)
      group by selected.id
      having count(*) > 1
    ) then
      raise exception 'Prerequisite courses must be unique';
    end if;

    insert into public.courses (college_id, course_name, course_code, course_desc)
    values (request.college_id, request.course_name, request.course_code, request.course_info)
    returning id into added_course_id;

    insert into public.course_prerequisites (course_id, prereq_course_id)
    select added_course_id, selected.id
    from unnest(coalesce(prerequisite_course_ids, array[]::bigint[])) as selected(id);
  elsif coalesce(cardinality(prerequisite_course_ids), 0) > 0 then
    raise exception 'Prerequisites can only be linked when approving a request';
  end if;

  update public.course_requests
  set approval_status = case when approve then 'Approved' else 'Denied' end::public.course_request_status
  where id = request_id;
end;
$$;

revoke all on function public.review_course_request(bigint, boolean, bigint[]) from public, anon;
grant execute on function public.review_course_request(bigint, boolean, bigint[]) to authenticated;
