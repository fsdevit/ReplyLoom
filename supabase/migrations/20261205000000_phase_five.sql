-- Plan and billing support follows the review workflow and inbox migrations.
drop function if exists public.reserve_reply_usage(uuid);

alter table public.plans_state
  add column cancel_at_period_end boolean not null default false;

create function public.reserve_reply_usage(target_user_id uuid, limit_for_user integer)
returns table (allowed boolean, replies_generated integer, monthly_limit integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_period date := date_trunc('month', now())::date;
  updated_count integer;
begin
  if target_user_id is null or (limit_for_user is not null and limit_for_user < 0) then
    raise exception 'A valid user id and reply limit are required.';
  end if;

  insert into public.usage (user_id, period, replies_generated)
  values (target_user_id, current_period, 0)
  on conflict (user_id, period) do nothing;

  update public.usage as u
  set replies_generated = u.replies_generated + 1
  where u.user_id = target_user_id
    and u.period = current_period
    and (limit_for_user is null or u.replies_generated < limit_for_user)
  returning u.replies_generated into updated_count;

  if updated_count is not null then
    return query select true, updated_count, limit_for_user;
    return;
  end if;

  select u.replies_generated
  into updated_count
  from public.usage as u
  where u.user_id = target_user_id
    and u.period = current_period;

  return query select false, coalesce(updated_count, 0), limit_for_user;
end;
$$;

revoke all on function public.reserve_reply_usage(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_reply_usage(uuid, integer) to service_role;

create table public.stripe_webhook_events (
  event_id text primary key,
  event_type text not null,
  status text not null default 'processing' check (status in ('processing', 'processed', 'failed')),
  processing_started_at timestamptz not null default now(),
  processed_at timestamptz,
  attempts integer not null default 1 check (attempts > 0),
  created_at timestamptz not null default now()
);

alter table public.stripe_webhook_events enable row level security;
revoke all on public.stripe_webhook_events from anon, authenticated;
grant all on public.stripe_webhook_events to service_role;

create function public.claim_stripe_webhook_event(target_event_id text, target_event_type text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  claimed_id text;
begin
  insert into public.stripe_webhook_events as existing (event_id, event_type)
  values (target_event_id, target_event_type)
  on conflict (event_id) do update
    set status = 'processing',
        processing_started_at = now(),
        attempts = existing.attempts + 1
    where existing.status = 'failed'
       or (existing.status = 'processing'
           and existing.processing_started_at < now() - interval '10 minutes')
  returning event_id into claimed_id;
  return claimed_id is not null;
end;
$$;

revoke all on function public.claim_stripe_webhook_event(text, text) from public, anon, authenticated;
grant execute on function public.claim_stripe_webhook_event(text, text) to service_role;

create table public.unanswered_review_reminder_runs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_of date not null,
  status text not null default 'processing' check (status in ('processing', 'sent')),
  review_count integer not null default 0 check (review_count >= 0),
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  primary key (user_id, week_of)
);

alter table public.unanswered_review_reminder_runs enable row level security;
revoke all on public.unanswered_review_reminder_runs from anon, authenticated;
grant all on public.unanswered_review_reminder_runs to service_role;

create function public.has_active_team_plan(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.businesses b
    join public.plans_state p on p.user_id = b.owner_id
    where b.id = target_business_id
      and p.plan in ('pro', 'multi')
      and (
        p.status in ('active', 'trialing')
        or (p.status = 'past_due' and p.current_period_end > now())
      )
  );
$$;

create or replace function public.is_business_member(target_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_business_owner(target_business_id)
    or (
      public.has_active_team_plan(target_business_id)
      and exists (
        select 1
        from public.team_members tm
        where tm.business_id = target_business_id
          and tm.user_id = auth.uid()
          and tm.status = 'active'
      )
    );
$$;

create or replace function public.can_manage_review_replies(target_review_id uuid)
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
        or (
          public.has_active_team_plan(l.business_id)
          and exists (
            select 1
            from public.team_members tm
            where tm.business_id = l.business_id
              and tm.user_id = auth.uid()
              and tm.role = 'manager'
              and tm.status = 'active'
          )
        )
      )
  );
$$;

revoke all on function public.has_active_team_plan(uuid) from public, anon;
revoke all on function public.is_business_member(uuid) from public, anon;
revoke all on function public.can_manage_review_replies(uuid) from public, anon;
grant execute on function public.has_active_team_plan(uuid) to authenticated;
grant execute on function public.is_business_member(uuid) to authenticated;
grant execute on function public.can_manage_review_replies(uuid) to authenticated;

drop policy tone_profiles_insert_owner on public.tone_profiles;
create policy tone_profiles_insert_owner on public.tone_profiles
  for insert to authenticated with check (
    public.is_business_owner(business_id)
    and (cardinality(sample_replies) = 0 or public.has_active_team_plan(business_id))
  );
drop policy tone_profiles_update_owner on public.tone_profiles;
create policy tone_profiles_update_owner on public.tone_profiles
  for update to authenticated using (public.is_business_owner(business_id))
  with check (
    public.is_business_owner(business_id)
    and (cardinality(sample_replies) = 0 or public.has_active_team_plan(business_id))
  );

drop policy team_members_insert_owner_manager_only on public.team_members;
create policy team_members_insert_owner_manager_only on public.team_members
  for insert to authenticated with check (
    public.is_business_owner(business_id)
    and public.has_active_team_plan(business_id)
    and role = 'manager'
    and user_id is null
    and status = 'invited'
  );
drop policy team_members_update_owner on public.team_members;
create policy team_members_update_owner on public.team_members
  for update to authenticated using (public.is_business_owner(business_id))
  with check (public.is_business_owner(business_id) and public.has_active_team_plan(business_id));

create function public.enforce_location_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  business_owner_id uuid;
  allowed_locations integer;
  subscribed_plan text;
  subscription_status text;
  paid_through timestamptz;
  existing_locations integer;
begin
  select owner_id into business_owner_id
  from public.businesses
  where id = new.business_id;

  if business_owner_id is null then
    raise exception 'The location must belong to a business owner.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(business_owner_id::text, 0));

  select location_limit, plan, status, current_period_end
  into allowed_locations, subscribed_plan, subscription_status, paid_through
  from public.plans_state
  where user_id = business_owner_id;

  if subscribed_plan is null
     or subscribed_plan = 'free'
     or subscription_status not in ('active', 'trialing', 'past_due')
     or (subscription_status = 'past_due' and (paid_through is null or paid_through <= now())) then
    allowed_locations := 1;
  end if;

  select count(*) into existing_locations
  from public.locations l
  join public.businesses b on b.id = l.business_id
  where b.owner_id = business_owner_id;

  if existing_locations >= coalesce(allowed_locations, 1) then
    raise exception 'Location limit reached for the current plan.' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger locations_enforce_plan_limit
before insert on public.locations
for each row execute function public.enforce_location_limit();

revoke all on function public.enforce_location_limit() from public, anon, authenticated;
grant execute on function public.enforce_location_limit() to authenticated, service_role;
