-- ============================================================================
-- GALERI ERTE RT 07 RW 03 — Skema Database, Storage & Kebijakan RLS Supabase
-- Jalankan script ini di Supabase Dashboard -> SQL Editor -> New query
-- Catatan: Script ini TIDAK menghapus tabel atau data yang sudah ada.
-- ============================================================================

-- 1. Tabel Galeri Foto & Video
create table if not exists public.gallery_items (
  id text primary key,
  title text not null check (char_length(trim(title)) between 1 and 200),
  type text not null default 'photo' check (type in ('photo', 'video')),
  category text not null default '',
  date text not null,
  url text not null check (url ~ '^(/src/assets/|/assets/|https?://)'),
  poster text not null default '',
  storage_path text not null default '' check (
    storage_path = '' or storage_path ~ '^(galeri|beranda)/[a-zA-Z0-9._-]+$'
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.gallery_items
  add column if not exists storage_path text not null default '';
alter table public.gallery_items
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_gallery_items_date
  on public.gallery_items (date desc, created_at desc);

-- 2. Tabel Pengaturan Media Beranda: public.siste_media (dipertahankan sesuai DB yang ada)
create table if not exists public.siste_media (
  key text primary key check (key in ('home_hero')),
  payload jsonb not null default '{}'::jsonb,
  storage_path text not null default '' check (
    storage_path = '' or storage_path ~ '^(galeri|beranda)/[a-zA-Z0-9._-]+$'
  ),
  updated_at timestamptz not null default now()
);

alter table public.siste_media
  add column if not exists payload jsonb not null default '{}'::jsonb;
alter table public.siste_media
  add column if not exists storage_path text not null default '';
alter table public.siste_media
  add column if not exists updated_at timestamptz not null default now();

-- 3. Hak Akses Schema, Tabel & Data API PostgreSQL
--    - Pengunjung (anon / authenticated): HANYA boleh membaca (SELECT)
--    - Operasi tulis (INSERT / UPDATE / DELETE): HANYA via Server API (service_role)
grant usage on schema public to anon, authenticated, service_role;

grant select on table public.gallery_items to anon, authenticated;
grant select on table public.siste_media to anon, authenticated;

revoke insert, update, delete on table public.gallery_items from anon, authenticated;
revoke insert, update, delete on table public.siste_media from anon, authenticated;

grant all privileges on table public.gallery_items to service_role;
grant all privileges on table public.siste_media to service_role;
grant all privileges on all sequences in schema public to service_role;

-- 4. Aktifkan Row Level Security (RLS)
alter table public.gallery_items enable row level security;
alter table public.siste_media enable row level security;

-- Bersihkan kebijakan tulis publik lama jika pernah dibuat sebelumnya
drop policy if exists "Validated insert gallery_items" on public.gallery_items;
drop policy if exists "Validated update gallery_items" on public.gallery_items;
drop policy if exists "Delete gallery_items" on public.gallery_items;
drop policy if exists "Public write gallery_items" on public.gallery_items;

drop policy if exists "Validated upsert siste_media" on public.siste_media;
drop policy if exists "Validated update siste_media" on public.siste_media;
drop policy if exists "Public write siste_media" on public.siste_media;
drop policy if exists "Enable insert for all users" on public.siste_media;
drop policy if exists "Enable update for all users" on public.siste_media;
drop policy if exists "Enable delete for all users" on public.siste_media;

-- Kebijakan Baca Publik: pengunjung dapat melihat data galeri dan pengaturan beranda
drop policy if exists "Public read gallery_items" on public.gallery_items;
create policy "Public read gallery_items"
  on public.gallery_items
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read siste_media" on public.siste_media;
create policy "Public read siste_media"
  on public.siste_media
  for select
  to anon, authenticated
  using (true);

-- 5. Bucket Supabase Storage: galeri-erte (baca publik; unggah/hapus hanya melalui Server API aman)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'galeri-erte',
  'galeri-erte',
  true,
  31457280,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 31457280,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'];

-- Hapus kebijakan tulis publik storage lama jika ada
drop policy if exists "Upload to galeri-erte bucket" on storage.objects;
drop policy if exists "Update galeri-erte bucket" on storage.objects;
drop policy if exists "Delete from galeri-erte bucket" on storage.objects;

drop policy if exists "Public read galeri-erte bucket" on storage.objects;
create policy "Public read galeri-erte bucket"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'galeri-erte');

-- 6. Aktifkan Realtime agar perubahan dari server langsung muncul di semua perangkat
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
      and tablename = 'siste_media'
  ) then
    alter publication supabase_realtime add table public.siste_media;
  end if;
end $$;

-- 7. Seed awal (tidak menimpa data yang sudah ada)
insert into public.gallery_items (id, title, type, category, date, url, poster, storage_path)
values
  ('gal-1', 'Kerja Bakti Membersihkan Jalan & Taman', 'photo', 'Kerja Bakti', '2026-12-01', '/src/assets/images/galeri_kerja_bakti_1796206240218.jpg', '', ''),
  ('gal-2', 'Perayaan Lomba Kemerdekaan HUT RI', 'photo', 'HUT RI', '2026-11-17', '/src/assets/images/galeri_hut_ri_1796206241407.jpg', '', ''),
  ('gal-3', 'Suasana Ronda Malam di Pos Kamling', 'photo', 'Ronda & Keamanan', '2026-11-28', '/src/assets/images/galeri_ronda_malam_1796206240808.jpg', '', ''),
  ('gal-4', 'Musyawarah Warga & Pengurus RT 07', 'photo', 'Rapat Warga', '2026-11-24', '/src/assets/images/galeri_rapat_warga_1796206241787.jpg', '', ''),
  ('gal-5', 'Video Dokumentasi Kegiatan Kebersamaan Warga', 'video', 'Video Kegiatan', '2026-12-03', '/src/assets/videos/kegiatan_warga_rt07.mp4', '/src/assets/images/hero_lingkungan_rt_1796206240809.jpg', '')
on conflict (id) do nothing;

insert into public.siste_media (key, payload, storage_path)
values (
  'home_hero',
  jsonb_build_object(
    'heroPhoto', '/src/assets/images/hero_lingkungan_rt_1796206240809.jpg',
    'heroTitle', 'LIKASAN RT 07 RW 03',
    'welcomeQuote', 'JANGAN HANYA SLOGAN NYA SAJA GUYUB RUKUN WUJUDKANLAH SLOGAN ITU',
    'heroBadge', 'GALERI ERTE',
    'heroBadgeEnabled', false,
    'headerTitle', 'Selamat Datang di Website'
  ),
  ''
)
on conflict (key) do nothing;

-- Muat ulang cache skema Data API (PostgREST)
notify pgrst, 'reload schema';
