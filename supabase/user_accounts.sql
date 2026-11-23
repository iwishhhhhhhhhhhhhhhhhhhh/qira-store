-- =====================================================================
-- Qira Store - Akun user untuk pengajuan penjualan
-- Cara pakai: buka Supabase > SQL Editor > New query > paste semua isi
-- file ini > klik Run. Aman dijalankan berulang kali.
-- =====================================================================

-- Setiap pengajuan baru disimpan bersama id akun yang mengajukannya,
-- supaya user bisa melihat statusnya di halaman "Transaksi saya".
-- Pengajuan lama (sebelum ada login) tetap ada, user_id-nya kosong.
alter table public.sell_requests
  add column if not exists user_id uuid references auth.users (id) on delete set null;

alter table public.sell_requests
  add column if not exists created_at timestamptz not null default now();

create index if not exists sell_requests_user_id_created_at_idx
  on public.sell_requests (user_id, created_at desc);

-- Tabel hanya dibaca/diubah oleh server (secret key). Browser tidak bisa
-- membaca data pengajuan siapa pun secara langsung.
alter table public.sell_requests enable row level security;
