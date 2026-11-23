-- =====================================================================
-- Qira Store - Tabel Aturan Potongan Harga
-- Cara pakai: buka Supabase > SQL Editor > New query > paste semua isi
-- file ini > klik Run. Aman dijalankan berulang kali.
-- =====================================================================

create table if not exists public.deduction_rules (
  id          text primary key,
  group_name  text    not null,
  label       text    not null,
  type        text    not null check (type in ('percent', 'fixed')),
  value       bigint  not null check (value >= 0),
  selection   text    not null default 'single' check (selection in ('single', 'multiple')),
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint deduction_rules_percent_max check (type <> 'percent' or value <= 100)
);

-- Kunci akses publik. Server memakai secret key (bypass RLS),
-- jadi tabel ini tidak bisa dibaca/diubah langsung dari browser.
alter table public.deduction_rules enable row level security;

-- Data awal (nilai CONTOH, silakan ubah lewat dashboard admin).
-- "on conflict do nothing" = tidak menimpa data yang sudah kamu ubah.
insert into public.deduction_rules
  (id, group_name, label, type, value, selection, is_active, sort_order)
values
  ('layar-goresan-ringan', 'Layar', 'Ada goresan ringan', 'percent', 10, 'single', true, 10),
  ('layar-retak', 'Layar', 'Retak atau rusak', 'percent', 35, 'single', true, 20),
  ('bodi-lecet-ringan', 'Bodi', 'Ada lecet ringan', 'percent', 5, 'single', true, 110),
  ('bodi-penyok', 'Bodi', 'Penyok atau rusak', 'percent', 15, 'single', true, 120),
  ('baterai-80-89', 'Baterai', 'Kesehatan baterai 80-89%', 'percent', 5, 'single', true, 210),
  ('baterai-di-bawah-80', 'Baterai', 'Kesehatan baterai di bawah 80%', 'percent', 10, 'single', true, 220),
  ('fungsi-face-id', 'Fungsi', 'Face ID / Touch ID tidak berfungsi', 'fixed', 1500000, 'multiple', true, 310),
  ('fungsi-kamera', 'Fungsi', 'Kamera bermasalah', 'fixed', 500000, 'multiple', true, 320),
  ('fungsi-speaker-mic', 'Fungsi', 'Speaker atau mikrofon bermasalah', 'fixed', 300000, 'multiple', true, 330),
  ('fungsi-tombol-fisik', 'Fungsi', 'Tombol fisik tidak berfungsi', 'fixed', 250000, 'multiple', true, 340),
  ('kelengkapan-tanpa-dus', 'Kelengkapan', 'Tanpa dus dan charger', 'fixed', 150000, 'multiple', true, 410)
on conflict (id) do nothing;
