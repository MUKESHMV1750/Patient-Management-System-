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

-- ============================================================
-- AI Chat & Real-Time Live Chat Tables
-- ============================================================

create table if not exists public.ai_chat_messages (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.users(id) on delete cascade,
 role text not null check (role in ('user', 'assistant')),
 content text not null,
 is_emergency boolean not null default false,
 created_at timestamptz not null default now()
);
create index if not exists ai_chat_user_created_idx on public.ai_chat_messages(user_id, created_at asc);

create table if not exists public.chat_conversations (
 id uuid primary key default gen_random_uuid(),
 patient_id uuid not null references public.users(id) on delete cascade,
 doctor_id uuid references public.users(id) on delete set null,
 assigned_by uuid references public.users(id) on delete set null,
 status text not null default 'active' check (status in ('active', 'closed', 'archived')),
 chat_enabled boolean not null default true,
 last_message_at timestamptz not null default now(),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists chat_conv_patient_idx on public.chat_conversations(patient_id, last_message_at desc);
create index if not exists chat_conv_doctor_idx on public.chat_conversations(doctor_id, last_message_at desc);

create table if not exists public.chat_messages (
 id uuid primary key default gen_random_uuid(),
 conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
 sender_id uuid not null references public.users(id) on delete cascade,
 sender_role text not null check (sender_role in ('patient', 'doctor', 'admin')),
 body text not null default '',
 delivery_status text not null default 'sent' check (delivery_status in ('sent', 'delivered', 'read')),
 created_at timestamptz not null default now()
);
create index if not exists chat_msg_conv_created_idx on public.chat_messages(conversation_id, created_at asc);

create table if not exists public.chat_attachments (
 id uuid primary key default gen_random_uuid(),
 message_id uuid not null references public.chat_messages(id) on delete cascade,
 file_name text not null,
 file_url text not null,
 mime_type text not null,
 file_size integer not null check (file_size > 0),
 created_at timestamptz not null default now()
);
create index if not exists chat_attach_msg_idx on public.chat_attachments(message_id);

create table if not exists public.chat_read_receipts (
 id uuid primary key default gen_random_uuid(),
 message_id uuid not null references public.chat_messages(id) on delete cascade,
 user_id uuid not null references public.users(id) on delete cascade,
 read_at timestamptz not null default now(),
 unique (message_id, user_id)
);
create index if not exists chat_receipts_msg_idx on public.chat_read_receipts(message_id);

create table if not exists public.chat_permissions (
 user_id uuid primary key references public.users(id) on delete cascade,
 can_use_live_chat boolean not null default true,
 can_use_ai_chat boolean not null default true,
 is_blocked boolean not null default false,
 blocked_reason text,
 updated_at timestamptz not null default now()
);

alter table public.ai_chat_messages enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_attachments enable row level security;
alter table public.chat_read_receipts enable row level security;
alter table public.chat_permissions enable row level security;
