insert into public.colleges (college_name)
values
  ('Br. Andrew Gonzalez FSC College of Education'),
  ('Tanada-Diokno School of Law'),
  ('College of Liberal Arts'),
  ('College of Science'),
  ('Gokongwei College of Engineering'),
  ('Ramon V. del Rosario College of Business'),
  ('School of Economics')
on conflict (college_name) do nothing;
