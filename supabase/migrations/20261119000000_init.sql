-- Yan Family Calendar: families, up to five members each, and shared events.
-- Every table is protected by row level security: people only ever see their own family.

create table public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our family',
  created_by uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.family_members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  -- Null until the person signs in. Children can be members without a login.
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 60),
  color text not null default 'lilac' check (color in ('rose', 'sage', 'sky', 'lilac', 'sand', 'teal')),
  role text not null default 'other' check (role in ('parent', 'child', 'other')),
  -- Used to link an invited person to their login the first time they sign in.
  email text,
  created_at timestamptz not null default now(),
  unique (family_id, user_id)
);
create index family_members_user_idx on public.family_members (user_id);
create index family_members_email_idx on public.family_members (lower(email));

create table public.events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  all_day boolean not null default false,
  member_ids uuid[] not null default '{}',
  category text not null default 'general'
    check (category in ('general', 'school', 'work', 'sport', 'health', 'social', 'travel', 'birthday', 'meal')),
  location text,
  notes text,
  source text not null default 'local' check (source in ('local', 'google', 'outlook')),
  external_id text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at >= starts_at),
  unique (family_id, source, external_id)
);
create index events_family_time_idx on public.events (family_id, starts_at, ends_at);

-- Keep updated_at current.
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger events_touch before update on public.events
for each row execute function public.touch_updated_at();

-- A family holds at most five people.
create function public.enforce_family_size() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.family_members where family_id = new.family_id) >= 5 then
    raise exception 'A family can have at most 5 members';
  end if;
  return new;
end $$;
create trigger family_members_limit before insert on public.family_members
for each row execute function public.enforce_family_size();

-- Membership check used by every policy. security definer avoids recursive RLS lookups.
create function public.is_family_member(fid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.family_members
    where family_id = fid and user_id = (select auth.uid())
  );
$$;

-- Called by the app after sign-in. Returns the user's family id:
--  1. the family they already belong to, or
--  2. a family that invited their email address (links the invite to their login), or
--  3. a brand-new family with them as the first parent.
create function public.ensure_family() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  mail text := lower(coalesce(auth.jwt() ->> 'email', ''));
  fid uuid;
begin
  if uid is null then
    raise exception 'Not signed in';
  end if;

  select family_id into fid from public.family_members where user_id = uid limit 1;
  if fid is not null then return fid; end if;

  update public.family_members set user_id = uid
  where id = (
    select id from public.family_members
    where user_id is null and mail <> '' and lower(email) = mail
    order by created_at limit 1
  )
  returning family_id into fid;
  if fid is not null then return fid; end if;

  insert into public.families (created_by) values (uid) returning id into fid;
  insert into public.family_members (family_id, user_id, name, role, email, color)
  values (fid, uid, coalesce(nullif(split_part(mail, '@', 1), ''), 'Me'), 'parent', mail, 'rose');
  return fid;
end $$;

revoke execute on function public.ensure_family() from public, anon;
grant execute on function public.ensure_family() to authenticated;
revoke execute on function public.is_family_member(uuid) from public, anon;
grant execute on function public.is_family_member(uuid) to authenticated;

alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.events enable row level security;

create policy "Members can view their family" on public.families
  for select to authenticated using (public.is_family_member(id));
create policy "Members can rename their family" on public.families
  for update to authenticated using (public.is_family_member(id)) with check (public.is_family_member(id));

create policy "Members can view family members" on public.family_members
  for select to authenticated using (public.is_family_member(family_id));
create policy "Members can add family members" on public.family_members
  for insert to authenticated with check (public.is_family_member(family_id));
create policy "Members can edit family members" on public.family_members
  for update to authenticated using (public.is_family_member(family_id)) with check (public.is_family_member(family_id));
create policy "Members can remove family members" on public.family_members
  for delete to authenticated using (public.is_family_member(family_id));

create policy "Members can view events" on public.events
  for select to authenticated using (public.is_family_member(family_id));
create policy "Members can add events" on public.events
  for insert to authenticated with check (public.is_family_member(family_id));
create policy "Members can edit events" on public.events
  for update to authenticated using (public.is_family_member(family_id)) with check (public.is_family_member(family_id));
create policy "Members can delete events" on public.events
  for delete to authenticated using (public.is_family_member(family_id));
