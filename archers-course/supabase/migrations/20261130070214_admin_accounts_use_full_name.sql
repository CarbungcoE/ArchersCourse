-- user_profiles stores a single full_name column (first_name/last_name were dropped).
create or replace function public.list_admin_accounts()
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
      nullif(btrim(profiles.full_name), ''),
      coalesce(users.raw_app_meta_data ->> 'role', '') = 'admin',
      users.created_at
    from auth.users as users
    left join public.user_profiles as profiles on profiles.id = users.id
    order by users.email;
end;
$$;
