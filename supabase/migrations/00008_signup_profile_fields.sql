create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
    user_full_name text;
    user_display_name text;
begin
    user_full_name := coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
        split_part(new.email, '@', 1)
    );
    user_display_name := coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        user_full_name
    );

    insert into public.profiles (
        id,
        full_name,
        display_name,
        country,
        city,
        avatar_url
    )
    values (
        new.id,
        user_full_name,
        user_display_name,
        nullif(trim(new.raw_user_meta_data ->> 'country'), ''),
        nullif(trim(new.raw_user_meta_data ->> 'city'), ''),
        new.raw_user_meta_data ->> 'avatar_url'
    );
    return new;
end;
$$;