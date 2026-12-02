-- Ulasan pelanggan. Hanya user yang punya pengajuan berstatus "completed"
-- yang bisa menulis ulasan (dicek di server), satu ulasan per transaksi.
-- Jalankan sekali di Supabase -> SQL Editor. Aman dijalankan ulang.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  sell_request_reference text unique,
  display_name text not null,
  device text,
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (char_length(comment) between 10 and 600),
  is_sample boolean not null default false,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists reviews_published_created_idx
  on public.reviews (is_published, created_at desc);

-- Hanya dibaca/ditulis server (secret key).
alter table public.reviews enable row level security;

-- Contoh ulasan supaya bagian ulasan tidak kosong. Ditandai is_sample = true
-- dan tampil dengan label "Contoh" di website. Hapus kapan saja dengan:
--   delete from public.reviews where is_sample;
insert into public.reviews (display_name, device, rating, comment, is_sample, created_at)
select * from (values
  ('Rizky A.', 'iPhone 13 128 GB', 5::smallint, 'Estimasi di website sama dengan harga akhir setelah dicek. Prosesnya cepat dan adminnya responsif lewat WhatsApp.', true, now() - interval '20 days'),
  ('Sinta P.', 'Samsung Galaxy S22 256 GB', 5::smallint, 'Suka karena rincian potongannya jelas dari awal, jadi tidak ada kejutan waktu pemeriksaan.', true, now() - interval '14 days'),
  ('Dimas H.', 'iPhone 11 64 GB', 4::smallint, 'Harga sesuai kondisi HP. Status pengajuan bisa dipantau dari akun, jadi tidak perlu tanya-tanya terus.', true, now() - interval '9 days'),
  ('Ayu L.', 'Xiaomi 13T 256 GB', 5::smallint, 'Daftar pakai Google, isi kondisi HP, langsung dapat harga. Dihubungi admin di hari yang sama.', true, now() - interval '5 days'),
  ('Fajar N.', 'iPhone 12 Pro 128 GB', 4::smallint, 'Prosesnya transparan. Ada sedikit potongan karena baterai, tapi memang sudah tertulis di rincian.', true, now() - interval '2 days')
) as sample(display_name, device, rating, comment, is_sample, created_at)
where not exists (select 1 from public.reviews where is_sample);

notify pgrst, 'reload schema';

select count(*) as jumlah_ulasan from public.reviews;
