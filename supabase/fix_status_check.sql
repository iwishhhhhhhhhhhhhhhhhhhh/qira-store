-- Qira Store: izinkan status "rejected" (Ditolak) di tabel sell_requests.
-- Sebelumnya aturan database menolak status ini, sehingga admin gagal
-- menandai pengajuan sebagai Ditolak. Aturan lama: pending, contacted,
-- completed, cancelled. "cancelled" tetap diizinkan agar data lama aman.
-- Aman dijalankan lebih dari sekali.

alter table public.sell_requests
  drop constraint if exists sell_requests_status_check;

alter table public.sell_requests
  add constraint sell_requests_status_check
  check (status in ('pending', 'contacted', 'completed', 'rejected', 'cancelled'));

-- Ringkasan status setelah perbaikan.
select status, count(*) as jumlah
from public.sell_requests
group by status
order by status;
