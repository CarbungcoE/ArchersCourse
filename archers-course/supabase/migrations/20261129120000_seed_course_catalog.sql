insert into public.colleges (college_name)
values ('College of Computer Studies')
on conflict (college_name) do nothing;

insert into public.courses (college_id, course_name, course_code)
select colleges.id, seed.course_name, seed.course_code
from public.colleges
cross join (
  values
    ('CCICOMP', 'CCICOMP'),
    ('CCDSALG', 'CCDSALG')
) as seed(course_name, course_code)
where colleges.college_name = 'College of Computer Studies'
on conflict (college_id, course_code) do update
set course_name = excluded.course_name;
