-- Keamanan: batas percobaan (rate limit) dan sesi admin yang bisa dicabut.
-- Jalankan sekali di Supabase -> SQL Editor. Aman dijalankan ulang.

-- 1) Batas percobaan -------------------------------------------------------
create table if not exists public.rate_limits (
  key text primary key,
  hits integer not null default 0,
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;

-- Tambah 1 hitungan untuk `p_key` dan kembalikan true jika masih di bawah
-- batas. Atomik: aman walau banyak permintaan datang bersamaan.
create or replace function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_hits integer;
begin
  insert into public.rate_limits as r (key, hits, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (key) do update
    set hits = case when r.reset_at <= now() then 1 else r.hits + 1 end,
        reset_at = case when r.reset_at <= now() then now() + make_interval(secs => p_window_seconds) else r.reset_at end
  returning hits into current_hits;

  -- Bersihkan baris lama sesekali supaya tabel tetap kecil.
  if random() < 0.01 then
    delete from public.rate_limits where reset_at < now() - interval '1 day';
  end if;

  return current_hits <= p_max;
end;
$$;

revoke all on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;

-- 2) Sesi admin ------------------------------------------------------------
create table if not exists public.admin_sessions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

alter table public.admin_sessions enable row level security;

notify pgrst, 'reload schema';

select 'ok' as hasil;
