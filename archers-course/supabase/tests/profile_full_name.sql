-- Run with psql against a disposable database after all migrations. Rolls back test data.
begin;

do $$
declare
  sample_id uuid := 'aaaaaaaa-0000-4000-8000-000000000001';
  long_name text := repeat('Long Unicode Name José ', 4);
begin
  if public.profile_name_from_metadata('{"full_name":"  Full Name  ","name":"Other"}') is distinct from 'Full Name' then
    raise exception 'full_name should be preferred and trimmed';
  end if;
  if public.profile_name_from_metadata('{"full_name":" ","name":"Name Fallback"}') is distinct from 'Name Fallback' then
    raise exception 'blank full_name should use name';
  end if;
  if public.profile_name_from_metadata('{"given_name":"Maria Clara","family_name":"Dela Cruz"}') is distinct from 'Maria Clara Dela Cruz' then
    raise exception 'separate name metadata should still work';
  end if;
  if public.profile_name_from_metadata('{}') is not null then
    raise exception 'missing names should stay null';
  end if;
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'user_profiles'
      and column_name in ('first_name', 'last_name')
  ) then raise exception 'legacy name columns remain'; end if;

  insert into auth.users (id, email, raw_user_meta_data)
  values (sample_id, 'full-name-migration-test@example.test',
    jsonb_build_object('full_name', long_name, 'year_level', '3', 'degree', 'Test Degree'));

  if not exists (
    select 1 from public.user_profiles
    where id = sample_id and full_name = btrim(long_name)
      and year_level = 3 and degree = 'Test Degree' and admin_status = false
  ) then raise exception 'new-user trigger did not save the full name and profile fields'; end if;

  if has_table_privilege('anon', 'public.review_catalog', 'SELECT') then
    raise exception 'anonymous review access must stay disabled';
  end if;
  if not has_table_privilege('authenticated', 'public.review_catalog', 'SELECT') then
    raise exception 'authenticated review access must remain enabled';
  end if;
end;
$$;

rollback;
