create extension if not exists pgcrypto with schema extensions;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  language text not null default 'en',
  notification_preferences jsonb not null default '{"urgent_alerts":true,"monthly_reports":true}'::jsonb,
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plans_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'pro', 'multi')),
  location_limit integer not null default 1 check (location_limit > 0),
  stripe_customer_id text unique,
  stripe_subscription_id text,
  status text not null default 'active',
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create table public.usage (
  user_id uuid not null references public.profiles (id) on delete cascade,
  period date not null check (period = date_trunc('month', period)::date),
  replies_generated integer not null default 0 check (replies_generated >= 0),
  primary key (user_id, period)
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  type text not null default '',
  city text not null default '',
  languages text[] not null default array['en']::text[],
  created_at timestamptz not null default now()
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  address text not null default '',
  google_review_url text,
  timezone text not null default 'UTC',
  google_connection_status text not null default 'none'
    check (google_connection_status in ('none', 'pending', 'connected')),
  created_at timestamptz not null default now()
);

create table public.tone_profiles (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses (id) on delete cascade,
  tone text not null default 'warm' check (tone in ('warm', 'professional', 'playful', 'concise')),
  do_list text[] not null default '{}'::text[],
  dont_list text[] not null default '{}'::text[],
  signature text not null default '',
  owner_name text not null default '',
  sample_replies text[] not null default '{}'::text[],
  default_length text not null default 'medium' check (default_length in ('short', 'medium')),
  created_at timestamptz not null default now()
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations (id) on delete cascade,
  author text not null default '',
  rating integer not null check (rating between 1 and 5),
  text text not null,
  language text not null default 'en',
  review_date timestamptz not null default now(),
  source text not null default 'paste' check (source in ('paste', 'csv', 'google')),
  text_hash text,
  sentiment double precision check (sentiment between -1 and 1),
  urgency text not null default 'none' check (urgency in ('none', 'high')),
  urgency_reason text,
  status text not null default 'needs_reply' check (status in ('needs_reply', 'replied', 'flagged')),
  created_at timestamptz not null default now()
);

create table public.review_topics (
  review_id uuid not null references public.reviews (id) on delete cascade,
  topic text not null check (
    topic in ('service', 'food', 'price', 'cleanliness', 'wait time', 'staff', 'quality', 'location', 'other')
  ),
  sentiment double precision not null check (sentiment between -1 and 1),
  primary key (review_id, topic)
);

create table public.reply_drafts (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.reviews (id) on delete cascade,
  variant integer not null check (variant between 1 and 3),
  body text not null,
  chosen boolean not null default false,
  marked_published_at timestamptz,
  created_at timestamptz not null default now(),
  unique (review_id, variant)
);

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations (id) on delete cascade,
  review_id uuid not null references public.reviews (id) on delete cascade,
  type text not null,
  sent_at timestamptz
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations (id) on delete cascade,
  period date not null check (period = date_trunc('month', period)::date),
  data jsonb not null default '{}'::jsonb,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (location_id, period)
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete cascade,
  email text not null check (email = lower(email)),
  role text not null default 'manager' check (role in ('owner', 'manager')),
  status text not null default 'invited' check (status in ('invited', 'active')),
  created_at timestamptz not null default now()
);

create index plans_state_subscription_idx on public.plans_state (stripe_subscription_id)
  where stripe_subscription_id is not null;
create index plans_state_status_idx on public.plans_state (status);
create index usage_period_idx on public.usage (period);
create index businesses_owner_id_idx on public.businesses (owner_id);
create index locations_business_id_idx on public.locations (business_id);
create index locations_google_status_idx on public.locations (google_connection_status);
create index reviews_location_id_idx on public.reviews (location_id);
create index reviews_status_idx on public.reviews (status);
create index reviews_rating_idx on public.reviews (rating);
create index reviews_urgency_idx on public.reviews (urgency);
create index reviews_sentiment_idx on public.reviews (sentiment);
create index reviews_review_date_idx on public.reviews (review_date desc);
create index reviews_source_idx on public.reviews (source);
create unique index reviews_location_text_hash_idx on public.reviews (location_id, text_hash)
  where text_hash is not null;
create index review_topics_topic_idx on public.review_topics (topic);
create index reply_drafts_review_id_idx on public.reply_drafts (review_id);
create index reply_drafts_chosen_idx on public.reply_drafts (chosen);
create index alerts_location_id_idx on public.alerts (location_id);
create index alerts_review_id_idx on public.alerts (review_id);
create index alerts_sent_at_idx on public.alerts (sent_at);
create index reports_location_id_idx on public.reports (location_id);
create index reports_period_idx on public.reports (period);
create index team_members_business_id_idx on public.team_members (business_id);
create index team_members_user_id_idx on public.team_members (user_id);
create index team_members_status_idx on public.team_members (status);
create index team_members_email_idx on public.team_members (email);
create index team_members_membership_idx on public.team_members (business_id, user_id, role, status);
create unique index team_members_business_email_idx on public.team_members (business_id, email);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger plans_state_set_updated_at
before update on public.plans_state
for each row execute function public.set_updated_at();

create function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_month date := date_trunc('month', now())::date;
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do update
    set email = excluded.email;

  insert into public.plans_state (user_id, plan, location_limit, status)
  values (new.id, 'free', 1, 'active')
  on conflict (user_id) do nothing;

  insert into public.usage (user_id, period, replies_generated)
  values (new.id, current_month, 0)
  on conflict (user_id, period) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create function public.handle_auth_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
    set email = lower(new.email)
    where id = new.id;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
after update of email on auth.users
for each row execute function public.handle_auth_user_email_change();

create function public.is_business_owner(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = target_business_id
      and b.owner_id = auth.uid()
  );
$$;

create function public.is_business_member(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_business_owner(target_business_id)
    or exists (
      select 1
      from public.team_members tm
      where tm.business_id = target_business_id
        and tm.user_id = auth.uid()
        and tm.status = 'active'
    );
$$;

create function public.is_location_member(target_location_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.locations l
    where l.id = target_location_id
      and public.is_business_member(l.business_id)
  );
$$;

create function public.owns_location(target_location_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.locations l
    where l.id = target_location_id
      and public.is_business_owner(l.business_id)
  );
$$;

create function public.is_review_member(target_review_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.reviews r
    where r.id = target_review_id
      and public.is_location_member(r.location_id)
  );
$$;

create function public.owns_review(target_review_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.reviews r
    where r.id = target_review_id
      and public.owns_location(r.location_id)
  );
$$;

create function public.can_manage_review_replies(target_review_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.reviews r
    join public.locations l on l.id = r.location_id
    where r.id = target_review_id
      and (
        public.is_business_owner(l.business_id)
        or exists (
          select 1
          from public.team_members tm
          where tm.business_id = l.business_id
            and tm.user_id = auth.uid()
            and tm.role = 'manager'
            and tm.status = 'active'
        )
      )
  );
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.handle_auth_user_email_change() from public, anon, authenticated;
revoke all on function public.is_business_owner(uuid) from public, anon;
revoke all on function public.is_business_member(uuid) from public, anon;
revoke all on function public.is_location_member(uuid) from public, anon;
revoke all on function public.owns_location(uuid) from public, anon;
revoke all on function public.is_review_member(uuid) from public, anon;
revoke all on function public.owns_review(uuid) from public, anon;
revoke all on function public.can_manage_review_replies(uuid) from public, anon;

grant execute on function public.is_business_owner(uuid) to authenticated;
grant execute on function public.is_business_member(uuid) to authenticated;
grant execute on function public.is_location_member(uuid) to authenticated;
grant execute on function public.owns_location(uuid) to authenticated;
grant execute on function public.is_review_member(uuid) to authenticated;
grant execute on function public.owns_review(uuid) to authenticated;
grant execute on function public.can_manage_review_replies(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.plans_state enable row level security;
alter table public.usage enable row level security;
alter table public.businesses enable row level security;
alter table public.locations enable row level security;
alter table public.tone_profiles enable row level security;
alter table public.reviews enable row level security;
alter table public.review_topics enable row level security;
alter table public.reply_drafts enable row level security;
alter table public.alerts enable row level security;
alter table public.reports enable row level security;
alter table public.team_members enable row level security;

grant select, insert, update, delete on public.profiles, public.plans_state, public.usage,
  public.businesses, public.locations, public.tone_profiles, public.reviews, public.review_topics,
  public.reply_drafts, public.alerts, public.reports, public.team_members to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_delete_denied on public.profiles
  for delete to authenticated using (false);

create policy plans_state_select_own on public.plans_state
  for select to authenticated using (user_id = auth.uid());
create policy plans_state_insert_denied on public.plans_state
  for insert to authenticated with check (false);
create policy plans_state_update_denied on public.plans_state
  for update to authenticated using (false) with check (false);
create policy plans_state_delete_denied on public.plans_state
  for delete to authenticated using (false);

create policy usage_select_own on public.usage
  for select to authenticated using (user_id = auth.uid());
create policy usage_insert_denied on public.usage
  for insert to authenticated with check (false);
create policy usage_update_denied on public.usage
  for update to authenticated using (false) with check (false);
create policy usage_delete_denied on public.usage
  for delete to authenticated using (false);

create policy businesses_select_member on public.businesses
  for select to authenticated using (public.is_business_member(id));
create policy businesses_insert_owner on public.businesses
  for insert to authenticated with check (owner_id = auth.uid());
create policy businesses_update_owner on public.businesses
  for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy businesses_delete_owner on public.businesses
  for delete to authenticated using (owner_id = auth.uid());

create policy locations_select_member on public.locations
  for select to authenticated using (public.is_business_member(business_id));
create policy locations_insert_owner on public.locations
  for insert to authenticated with check (public.is_business_owner(business_id));
create policy locations_update_owner on public.locations
  for update to authenticated using (public.is_business_owner(business_id))
  with check (public.is_business_owner(business_id));
create policy locations_delete_owner on public.locations
  for delete to authenticated using (public.is_business_owner(business_id));

create policy tone_profiles_select_member on public.tone_profiles
  for select to authenticated using (public.is_business_member(business_id));
create policy tone_profiles_insert_owner on public.tone_profiles
  for insert to authenticated with check (public.is_business_owner(business_id));
create policy tone_profiles_update_owner on public.tone_profiles
  for update to authenticated using (public.is_business_owner(business_id))
  with check (public.is_business_owner(business_id));
create policy tone_profiles_delete_owner on public.tone_profiles
  for delete to authenticated using (public.is_business_owner(business_id));

create policy reviews_select_member on public.reviews
  for select to authenticated using (public.is_location_member(location_id));
create policy reviews_insert_owner on public.reviews
  for insert to authenticated with check (public.owns_location(location_id));
create policy reviews_update_owner on public.reviews
  for update to authenticated using (public.owns_location(location_id))
  with check (public.owns_location(location_id));
create policy reviews_delete_owner on public.reviews
  for delete to authenticated using (public.owns_location(location_id));

create policy review_topics_select_member on public.review_topics
  for select to authenticated using (public.is_review_member(review_id));
create policy review_topics_insert_owner on public.review_topics
  for insert to authenticated with check (public.owns_review(review_id));
create policy review_topics_update_owner on public.review_topics
  for update to authenticated using (public.owns_review(review_id))
  with check (public.owns_review(review_id));
create policy review_topics_delete_owner on public.review_topics
  for delete to authenticated using (public.owns_review(review_id));

create policy reply_drafts_select_member on public.reply_drafts
  for select to authenticated using (public.is_review_member(review_id));
create policy reply_drafts_insert_reply_manager on public.reply_drafts
  for insert to authenticated with check (public.can_manage_review_replies(review_id));
create policy reply_drafts_update_reply_manager on public.reply_drafts
  for update to authenticated using (public.can_manage_review_replies(review_id))
  with check (public.can_manage_review_replies(review_id));
create policy reply_drafts_delete_owner on public.reply_drafts
  for delete to authenticated using (public.owns_review(review_id));

create policy alerts_select_member on public.alerts
  for select to authenticated using (public.is_location_member(location_id));
create policy alerts_insert_owner on public.alerts
  for insert to authenticated with check (public.owns_location(location_id));
create policy alerts_update_owner on public.alerts
  for update to authenticated using (public.owns_location(location_id))
  with check (public.owns_location(location_id));
create policy alerts_delete_owner on public.alerts
  for delete to authenticated using (public.owns_location(location_id));

create policy reports_select_member on public.reports
  for select to authenticated using (public.is_location_member(location_id));
create policy reports_insert_owner on public.reports
  for insert to authenticated with check (public.owns_location(location_id));
create policy reports_update_owner on public.reports
  for update to authenticated using (public.owns_location(location_id))
  with check (public.owns_location(location_id));
create policy reports_delete_owner on public.reports
  for delete to authenticated using (public.owns_location(location_id));

create policy team_members_select_owner_or_invitee on public.team_members
  for select to authenticated using (
    public.is_business_owner(business_id)
    or user_id = auth.uid()
    or (
      status = 'invited'
      and lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );
create policy team_members_insert_owner_manager_only on public.team_members
  for insert to authenticated with check (
    public.is_business_owner(business_id)
    and role = 'manager'
    and user_id is null
    and status = 'invited'
  );
create policy team_members_update_owner on public.team_members
  for update to authenticated using (public.is_business_owner(business_id))
  with check (public.is_business_owner(business_id));
create policy team_members_delete_owner on public.team_members
  for delete to authenticated using (public.is_business_owner(business_id));

create function public.reserve_reply_usage(target_user_id uuid)
returns table (allowed boolean, replies_generated integer, monthly_limit integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_period date := date_trunc('month', now())::date;
  selected_limit integer;
  updated_count integer;
begin
  if target_user_id is null then
    raise exception 'A user id is required.';
  end if;

  select case
      when plan in ('pro', 'multi') and status in ('active', 'trialing') then null
      else 5
    end
  into selected_limit
  from public.plans_state
  where user_id = target_user_id;

  if not found then
    selected_limit := 5;
  end if;

  insert into public.usage (user_id, period, replies_generated)
  values (target_user_id, current_period, 0)
  on conflict (user_id, period) do nothing;

  update public.usage as u
  set replies_generated = u.replies_generated + 1
  where u.user_id = target_user_id
    and u.period = current_period
    and (selected_limit is null or u.replies_generated < selected_limit)
  returning u.replies_generated into updated_count;

  if updated_count is not null then
    return query select true, updated_count, selected_limit;
    return;
  end if;

  select u.replies_generated
  into updated_count
  from public.usage as u
  where u.user_id = target_user_id
    and u.period = current_period;

  return query select false, coalesce(updated_count, 0), selected_limit;
end;
$$;

create function public.release_reply_usage(target_user_id uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.usage
  set replies_generated = replies_generated - 1
  where user_id = target_user_id
    and period = date_trunc('month', now())::date
    and replies_generated > 0;
$$;

revoke all on function public.reserve_reply_usage(uuid) from public, anon, authenticated;
revoke all on function public.release_reply_usage(uuid) from public, anon, authenticated;
grant execute on function public.reserve_reply_usage(uuid) to service_role;
grant execute on function public.release_reply_usage(uuid) to service_role;
