alter table public.profiles
    add column check_in_frequency text not null default 'weekly'
        check (check_in_frequency in ('daily', 'weekly')),
    add column main_goal text
        check (main_goal in (
            'understand_footprint',
            'reduce_footprint',
            'track_habits',
            'learn_sustainable_lifestyle'
        )),
    add column time_commitment text
        check (time_commitment in (
            'as_little_as_possible',
            'about_one_minute_daily',
            'more_details'
        )),
    add column focus_categories public.activity_category[] not null default '{}',
    add column recommendation_style text
        check (recommendation_style in (
            'quick_tips',
            'detailed',
            'weekly_challenges',
            'none'
        )),
    add column onboarding_preferences_completed_at timestamptz;

update public.profiles
set onboarding_preferences_completed_at = coalesce(wizard_completed_at, created_at, now())
where onboarding_preferences_completed_at is null;
