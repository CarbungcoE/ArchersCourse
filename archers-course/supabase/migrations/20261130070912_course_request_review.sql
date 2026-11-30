-- Students submit course requests from the add-course form; administrators
-- approve them (which creates the course) or deny them from /admin.

alter table public.course_requests
  add column course_info varchar(250) not null default '',
  -- The admin page links to the proof, so only allow web links (no javascript: URLs).
  add constraint course_requests_proof_is_web_link check (request_proof ~* '^https?://');

create function public.review_course_request(request_id bigint, approve boolean)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  request public.course_requests;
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

    insert into public.courses (college_id, course_name, course_code, course_desc)
    values (request.college_id, request.course_name, request.course_code, request.course_info);
  end if;

  update public.course_requests
  set approval_status = case when approve then 'Approved' else 'Denied' end::public.course_request_status
  where id = request_id;
end;
$$;

revoke all on function public.review_course_request(bigint, boolean) from public, anon;
grant execute on function public.review_course_request(bigint, boolean) to authenticated;
