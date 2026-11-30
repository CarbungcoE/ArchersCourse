create or replace function public.hook_restrict_signup_by_email(event jsonb)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  signup_email text := lower(btrim(event #>> '{user,email}'));
begin
  if signup_email = 'earlcarbungco@gmail.com'
    or signup_email ~ '^[^@[:space:]]+@dlsu[.]edu[.]ph$' then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object(
    'error',
    jsonb_build_object(
      'http_code', 403,
      'message', 'Only @dlsu.edu.ph addresses are allowed, except earlcarbungco@gmail.com.'
    )
  );
end;
$$;

revoke all on function public.hook_restrict_signup_by_email(jsonb)
  from public, anon, authenticated;
grant execute on function public.hook_restrict_signup_by_email(jsonb)
  to supabase_auth_admin;
