-- =====================================================================
-- Qira Store - Profil akun user (username)
-- Akun dibuat lewat Google, lalu user wajib membuat username & password.
-- Setelah itu user bisa masuk dengan Google atau username/email + password.
-- Cara pakai: Supabase > SQL Editor > paste isi file ini > Run.
-- Aman dijalankan berulang kali.
-- =====================================================================

create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  email      text not null,
  full_name  text,
  created_at timestamptz not null default now()
);

create index if not exists profiles_email_idx on public.profiles (lower(email));

-- Hanya server (secret key) yang membaca/menulis tabel ini.
alter table public.profiles enable row level security;

notify pgrst, 'reload schema';
