do $$
declare
  ccs_college_id bigint;
begin
  select id into ccs_college_id
  from public.colleges
  where college_name = 'College of Computer Studies';

  if ccs_college_id is null then
    raise exception 'College of Computer Studies is required for the demo catalog update';
  end if;

  if exists (
    select 1
    from public.courses
    where college_id = ccs_college_id
      and course_code in ('CSSWENG', 'CCINFOM', 'CSARCH1')
      and not (
        is_demo
        and (
          (course_code = 'CSSWENG' and course_name = 'Software Engineering')
          or (course_code = 'CCINFOM' and course_name = 'Introduction to Database SQL')
          or (course_code = 'CSARCH1' and course_name = 'Computer Architecture 1')
        )
      )
  ) then
    raise exception 'A target demo course code already belongs to a different course';
  end if;

  if exists (
    select 1
    from public.courses as legacy
    join public.courses as target on target.college_id = legacy.college_id
    where legacy.college_id = ccs_college_id
      and (
        (legacy.course_code = 'DEMO-SOFTWARE' and target.course_code = 'CSSWENG')
        or (legacy.course_code = 'DEMO-DATABASE' and target.course_code = 'CCINFOM')
      )
  ) then
    raise exception 'Both legacy and final demo course codes exist';
  end if;

  if exists (
    select 1
    from public.courses
    where college_id = ccs_college_id
      and course_code in ('DEMO-SOFTWARE', 'DEMO-DATABASE')
      and not is_demo
  ) then
    raise exception 'Refusing to rename a non-demo course';
  end if;

  if exists (
    select 1
    from public.courses
    where college_id = ccs_college_id
      and course_code in (
        'DEMO-DATA-STRUCT', 'DEMO-NETWORKS', 'DEMO-WRITING', 'DEMO-HCI'
      )
      and not is_demo
  ) then
    raise exception 'Refusing to delete a non-demo course';
  end if;

  if not exists (
    select 1 from public.courses
    where college_id = ccs_college_id
      and is_demo
      and (
        (course_code = 'DEMO-SOFTWARE' and course_name = 'Software Engineering')
        or (course_code = 'CSSWENG' and course_name = 'Software Engineering')
      )
  ) then
    raise exception 'Expected the Software Engineering demo course';
  end if;

  if not exists (
    select 1 from public.courses
    where college_id = ccs_college_id
      and is_demo
      and (
        (course_code = 'DEMO-DATABASE' and course_name = 'Database Systems')
        or (course_code = 'CCINFOM' and course_name = 'Introduction to Database SQL')
      )
  ) then
    raise exception 'Expected the Database Systems demo course';
  end if;

  if exists (
    select 1
    from public.reviews as reviews
    join public.courses as courses on courses.id = reviews.course_id
    where courses.college_id = ccs_college_id
      and courses.course_code in (
        'DEMO-DATA-STRUCT', 'DEMO-NETWORKS', 'DEMO-WRITING', 'DEMO-HCI'
      )
      and not reviews.is_demo
  ) then
    raise exception 'Refusing to delete demo courses that contain non-demo reviews';
  end if;

  if exists (
    select 1
    from public.course_prerequisites as prerequisites
    join public.courses as courses
      on courses.id = prerequisites.course_id
      or courses.id = prerequisites.prereq_course_id
    where courses.college_id = ccs_college_id
      and courses.course_code in (
        'DEMO-DATA-STRUCT', 'DEMO-NETWORKS', 'DEMO-WRITING', 'DEMO-HCI'
      )
  ) then
    raise exception 'Refusing to delete demo courses referenced by prerequisites';
  end if;

  if exists (
    select 1
    from public.courses as courses
    join public.reviews as reviews on reviews.course_id = courses.id
    where courses.college_id = ccs_college_id
      and courses.course_code = 'CSARCH1'
      and reviews.is_demo
  ) then
    raise exception 'CSARCH1 must not have demo reviews';
  end if;
end;
$$;

delete from public.reviews as reviews
using public.courses as courses
join public.colleges as colleges on colleges.id = courses.college_id
where reviews.course_id = courses.id
  and colleges.college_name = 'College of Computer Studies'
  and courses.course_code in (
    'DEMO-DATA-STRUCT', 'DEMO-NETWORKS', 'DEMO-WRITING', 'DEMO-HCI'
  )
  and reviews.is_demo;

delete from public.courses as courses
using public.colleges as colleges
where colleges.id = courses.college_id
  and colleges.college_name = 'College of Computer Studies'
  and courses.course_code in (
    'DEMO-DATA-STRUCT', 'DEMO-NETWORKS', 'DEMO-WRITING', 'DEMO-HCI'
  )
  and courses.is_demo;

update public.courses
set course_code = 'CSSWENG',
    course_name = 'Software Engineering'
where course_code = 'DEMO-SOFTWARE'
  and is_demo
  and college_id = (
    select id from public.colleges where college_name = 'College of Computer Studies'
  );

update public.courses
set course_code = 'CCINFOM',
    course_name = 'Introduction to Database SQL'
where course_code = 'DEMO-DATABASE'
  and is_demo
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
select colleges.id, 'Computer Architecture 1', 'CSARCH1', 'Computer Science - General', true
from public.colleges as colleges
where colleges.college_name = 'College of Computer Studies'
  and not exists (
    select 1 from public.courses
    where college_id = colleges.id and course_code = 'CSARCH1'
  );
