-- Run in Supabase SQL Editor. UUID primary keys and user ownership on all business data.
create extension if not exists pgcrypto;
create table if not exists public.users (
 id uuid primary key default gen_random_uuid(), name text not null, email text not null unique,
 password_hash text not null, created_at timestamptz not null default now()
);
create table if not exists public.patients (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users(id) on delete cascade,
 name text not null, age integer not null check(age between 0 and 130), gender text not null check(gender in ('Male','Female','Other')),
 phone text not null, email text, address text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists patients_user_created_idx on public.patients(user_id, created_at desc);
create index if not exists patients_name_idx on public.patients using gin(to_tsvector('simple', name));
create table if not exists public.bills (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users(id) on delete cascade,
 patient_id uuid not null references public.patients(id) on delete restrict, description text not null,
 amount numeric(12,2) not null check(amount > 0), tax numeric(12,2) not null default 0 check(tax >= 0),
 total_amount numeric(12,2) not null check(total_amount > 0), payment_status text not null default 'Pending' check(payment_status in ('Pending','Paid','Failed','Cancelled')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists bills_user_created_idx on public.bills(user_id, created_at desc);
create table if not exists public.payments (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.users(id) on delete cascade,
 bill_id uuid not null references public.bills(id) on delete restrict, razorpay_order_id text not null unique,
 razorpay_payment_id text unique, razorpay_signature text, amount numeric(12,2) not null check(amount > 0),
 payment_status text not null default 'Created' check(payment_status in ('Created','Paid','Failed','Refunded')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists payments_bill_created_idx on public.payments(bill_id, created_at desc);
-- RLS is enabled. The Express API uses the service role key, which bypasses RLS; enforce user_id filters in every API query.
-- Do not expose the service role key to the browser. If using Supabase Auth directly, add policies based on auth.uid().
alter table public.users enable row level security;
alter table public.patients enable row level security;
alter table public.bills enable row level security;
alter table public.payments enable row level security;
