-- Add an explicit full name while preserving display_name for compatibility.
alter table public.profiles
    add column if not exists full_name text;

-- Preserve names already stored by the original trigger.
update public.profiles
set full_name = display_name
where full_name is null
  and display_name is not null;

-- Store the signup full_name metadata in both profile name fields.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
    user_full_name text;
begin
    user_full_name := coalesce(
        new.raw_user_meta_data ->> 'full_name',
        new.raw_user_meta_data ->> 'name',
        split_part(new.email, '@', 1)
    );

    insert into public.profiles (id, full_name, display_name, avatar_url)
    values (
        new.id,
        user_full_name,
        user_full_name,
        new.raw_user_meta_data ->> 'avatar_url'
    );
    return new;
end;
$$;
