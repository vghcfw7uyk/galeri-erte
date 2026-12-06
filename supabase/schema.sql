-- ============================================================================
-- GALERI ERTE RT 07 RW 03 — Skema Database & Storage Supabase
-- Jalankan script ini sekali di Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

-- 1. Tabel Galeri Foto & Video (publik bisa melihat tanpa login)
create table if not exists public.gallery_items (
  id text primary key,
  title text not null,
  type text not null check (type in ('photo', 'video')),
  category text not null default '',
  date text not null,
  url text not null,
  poster text not null default '',
  storage_path text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_gallery_items_date
  on public.gallery_items (date desc, created_at desc);

-- 2. Tabel Pengaturan Media Beranda (sinkronisasi foto utama antarperangkat)
create table if not exists public.site_media (
  key text primary key,
  payload jsonb not null default '{}'::jsonb,
  storage_path text not null default '',
  updated_at timestamptz not null default now()
);

-- 3. Tabel Pengaturan Admin Internal (hanya boleh diakses server via service_role)
create table if not exists public.admin_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- 4. Row Level Security (RLS)
alter table public.gallery_items enable row level security;
alter table public.site_media enable row level security;
alter table public.admin_settings enable row level security;

-- Pengunjung publik (tanpa login) boleh membaca seluruh foto & media beranda
drop policy if exists "Public read gallery_items" on public.gallery_items;
create policy "Public read gallery_items"
  on public.gallery_items
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read site_media" on public.site_media;
create policy "Public read site_media"
  on public.site_media
  for select
  to anon, authenticated
  using (true);

-- Tidak ada policy SELECT publik untuk admin_settings sehingga hash admin tetap aman di server

-- 5. Bucket Supabase Storage untuk menyimpan file foto & video secara permanen
insert into storage.buckets (id, name, public)
values ('galeri-erte', 'galeri-erte', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read galeri-erte bucket" on storage.objects;
create policy "Public read galeri-erte bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'galeri-erte');

-- 6. Aktifkan Realtime agar perubahan tambah/edit/hapus foto langsung tersinkronisasi
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gallery_items'
  ) then
    alter publication supabase_realtime add table public.gallery_items;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'site_media'
  ) then
    alter publication supabase_realtime add table public.site_media;
  end if;
end $$;

-- 7. Seed awal dokumentasi bawaan agar data lama tetap terjaga
insert into public.gallery_items (id, title, type, category, date, url, poster, storage_path)
values
  ('gal-1', 'Kerja Bakti Membersihkan Jalan & Taman', 'photo', 'Kerja Bakti', '2026-12-01', '/src/assets/images/galeri_kerja_bakti_1796206240218.jpg', '', ''),
  ('gal-2', 'Perayaan Lomba Kemerdekaan HUT RI', 'photo', 'HUT RI', '2026-11-17', '/src/assets/images/galeri_hut_ri_1796206241407.jpg', '', ''),
  ('gal-3', 'Suasana Ronda Malam di Pos Kamling', 'photo', 'Ronda & Keamanan', '2026-11-28', '/src/assets/images/galeri_ronda_malam_1796206240808.jpg', '', ''),
  ('gal-4', 'Musyawarah Warga & Pengurus RT 07', 'photo', 'Rapat Warga', '2026-11-24', '/src/assets/images/galeri_rapat_warga_1796206241787.jpg', '', ''),
  ('gal-5', 'Video Dokumentasi Kegiatan Kebersamaan Warga', 'video', 'Video Kegiatan', '2026-12-03', '/src/assets/videos/kegiatan_warga_rt07.mp4', '/src/assets/images/hero_lingkungan_rt_1796206240809.jpg', '')
on conflict (id) do nothing;
