-- =====================================================================
-- Qira Store - Statistik kunjungan website (traffic)
-- Cara pakai: Supabase > SQL Editor > New query > paste semua isi file
-- ini > klik Run. Aman dijalankan berulang kali.
--
-- Tanpa cookie pelacak dan tanpa menyimpan alamat IP: pengunjung unik
-- dihitung dari sidik acak harian (IP + browser + tanggal, di-hash),
-- jadi tidak bisa dipakai untuk melacak orang dari hari ke hari.
-- =====================================================================

create table if not exists public.page_views (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),

  host          text,                 -- domain yang dikunjungi (mis. localhost)
  path          text not null,        -- halaman, mis. /gadget/iphone-13
  is_entry      boolean not null default false,  -- halaman pertama dalam satu sesi

  session_id    text,                 -- acak per tab browser
  visitor_id    text,                 -- hash harian, untuk "pengunjung unik"

  referrer_host text,                 -- situs asal, mis. www.google.com
  source        text,                 -- google, instagram, whatsapp, langsung, ...
  utm_source    text,
  utm_medium    text,
  utm_campaign  text,
  search_query  text,                 -- kata yang dicari di kolom cari website

  device        text,                 -- mobile / tablet / desktop
  browser       text,
  os            text,
  country       text,
  city          text,

  duration_ms   integer,              -- lama halaman dibuka (diisi saat pindah halaman)
  not_found     boolean not null default false  -- halaman 404
);

create index if not exists page_views_created_at_idx on public.page_views (created_at desc);
create index if not exists page_views_path_idx on public.page_views (path);

-- Hanya server (secret key) yang boleh membaca/menulis.
alter table public.page_views enable row level security;

notify pgrst, 'reload schema';
