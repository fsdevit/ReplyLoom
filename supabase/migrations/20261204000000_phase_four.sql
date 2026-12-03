alter table public.locations
  add column google_account_id text,
  add column google_location_id text;

alter table public.reviews
  add column google_review_name text;

alter table public.alerts
  add column recipient_user_id uuid references public.profiles (id) on delete cascade;

create unique index alerts_review_recipient_type_idx
  on public.alerts (review_id, recipient_user_id, type);

drop policy alerts_select_member on public.alerts;
create policy alerts_select_recipient_member on public.alerts
  for select to authenticated using (
    public.is_location_member(location_id)
    and (recipient_user_id is null or recipient_user_id = auth.uid())
  );
drop policy alerts_insert_owner on public.alerts;
drop policy alerts_update_owner on public.alerts;
drop policy alerts_delete_owner on public.alerts;

create table public.google_connections (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  refresh_token_encrypted text not null,
  scope text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.google_connections enable row level security;
revoke all on public.google_connections from anon, authenticated;
grant all on public.google_connections to service_role;

create index google_connections_owner_id_idx on public.google_connections (owner_id);
create index reviews_urgency_status_date_idx on public.reviews (urgency, status, review_date desc);
create index reviews_google_review_name_idx on public.reviews (google_review_name) where google_review_name is not null;

create trigger google_connections_set_updated_at
before update on public.google_connections
for each row execute function public.set_updated_at();
