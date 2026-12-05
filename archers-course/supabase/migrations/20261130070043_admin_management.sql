-- Admin rights come from the JWT claim app_metadata.role (see public.is_admin()),
-- which browsers cannot write. These functions let an existing administrator
-- list accounts and grant or remove admin access from the app.

create function public.list_admin_accounts()
returns table (
  id uuid,
  email text,
  display_name text,
  is_admin boolean,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Only an administrator can list accounts'
      using errcode = '42501';
  end if;

  return query
    select
      users.id,
      users.email::text,
      nullif(btrim(concat_ws(' ', profiles.first_name, profiles.last_name)), ''),
      coalesce(users.raw_app_meta_data ->> 'role', '') = 'admin',
      users.created_at
    from auth.users as users
    left join public.user_profiles as profiles on profiles.id = users.id
    order by users.email;
end;
$$;

create function public.set_account_admin(target_user_id uuid, make_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_email text;
begin
  if not public.is_admin() then
    raise exception 'Only an administrator can change admin access'
      using errcode = '42501';
  end if;

  if target_user_id = auth.uid() and not make_admin then
    raise exception 'You cannot remove your own admin access'
      using errcode = '42501';
  end if;

  select users.email into target_email
  from auth.users as users
  where users.id = target_user_id;

  if not found then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;

  if make_admin and coalesce(lower(target_email), '') !~ '^[^@[:space:]]+@dlsu[.]edu[.]ph$' then
    raise exception 'Only @dlsu.edu.ph accounts can be administrators'
      using errcode = '42501';
  end if;

  update auth.users
  set raw_app_meta_data = case
    when make_admin then coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
    else coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
  end
  where id = target_user_id;

  update public.user_profiles
  set admin_status = make_admin
  where id = target_user_id;
end;
$$;

revoke all on function public.list_admin_accounts() from public, anon;
grant execute on function public.list_admin_accounts() to authenticated;

revoke all on function public.set_account_admin(uuid, boolean) from public, anon;
grant execute on function public.set_account_admin(uuid, boolean) to authenticated;
