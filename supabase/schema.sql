-- =====================================================================================
-- Achmad's Room - skema database Supabase  |  Supabase database schema
-- =====================================================================================
-- CARA PAKAI / HOW TO USE:
--   1. Buka Supabase -> project Anda -> SQL Editor -> New query.
--      Open Supabase -> your project -> SQL Editor -> New query.
--   2. Tempel SELURUH isi file ini, lalu klik Run.  Paste this whole file, then click Run.
--   3. Aman dijalankan berulang kali (idempotent): data yang sudah Anda ubah tidak ditimpa.
--      Safe to re-run any time: data you already edited is never overwritten.
--   4. Buat akun admin: Authentication -> Users -> Add user (email + password, centang
--      "Auto Confirm User"), lalu pastikan email itu terdaftar di tabel "admins" (bagian 7).
--
-- KEAMANAN / SECURITY: pengunjung hanya boleh MEMBACA konten yang berstatus tayang (published).
-- Hanya email yang ada di tabel "admins" yang boleh menambah/mengubah/menghapus. Jangan pernah
-- menaruh kunci "service_role" / "secret" di kode situs.
-- =====================================================================================

-- ---------- 1. Tabel / Tables ----------

-- Profil (satu baris saja) / Profile (single row)
create table if not exists public.profile (
  id int primary key default 1 check (id = 1),
  name text not null default '',
  alternate_names text[] not null default '{}',
  role_en text not null default '',
  role_id text not null default '',
  headline_en text not null default '',
  headline_id text not null default '',
  summary_en text not null default '',
  summary_id text not null default '',
  bio_en text not null default '',
  bio_id text not null default '',
  education_en text not null default '',
  education_id text not null default '',
  highlights_en text[] not null default '{}',
  highlights_id text[] not null default '{}',
  location text not null default '',
  email text not null default '',
  whatsapp text not null default '',
  github text not null default '',
  linkedin text not null default '',
  instagram text not null default '',
  cv_url text not null default '',
  photo_url text not null default '',
  photo_alt_url text not null default '',
  available boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Keahlian / Skills
create table if not exists public.skills (
  id text primary key default gen_random_uuid()::text,
  name text not null default '',
  icon text not null default 'code',
  category text not null default 'tools' check (category in ('frontend', 'backend', 'database', 'mobile', 'tools')),
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Proyek / Projects
create table if not exists public.projects (
  id text primary key default gen_random_uuid()::text,
  slug text not null unique,
  title_en text not null default '',
  title_id text not null default '',
  category_en text not null default '',
  category_id text not null default '',
  description_en text not null default '',
  description_id text not null default '',
  image_url text not null default '',
  tech text[] not null default '{}',
  live_url text not null default '',
  github_url text not null default '',
  year text not null default '',
  featured boolean not null default false,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Sertifikat / Certificates
create table if not exists public.certificates (
  id text primary key default gen_random_uuid()::text,
  slug text not null unique,
  title_en text not null default '',
  title_id text not null default '',
  issuer text not null default '',
  year text not null default '',
  image_url text not null default '',
  credential_url text not null default '',
  credential_id text not null default '',
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Daftar admin (email yang boleh mengedit) / Who may edit
create table if not exists public.admins (
  email text primary key
);

-- Pengaturan situs, mis. URL Deploy Hook Vercel (hanya admin) / Site settings (admin only)
create table if not exists public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------- 2. Trigger updated_at ----------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_updated_at on public.profile;
create trigger set_updated_at before update on public.profile for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.skills;
create trigger set_updated_at before update on public.skills for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.projects;
create trigger set_updated_at before update on public.projects for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.certificates;
create trigger set_updated_at before update on public.certificates for each row execute function public.set_updated_at();
drop trigger if exists set_updated_at on public.site_settings;
create trigger set_updated_at before update on public.site_settings for each row execute function public.set_updated_at();

-- ---------- 3. Fungsi is_admin() / admin check ----------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- 4. Hak akses tabel / Table grants (RLS tetap menentukan baris) ----------

grant usage on schema public to anon, authenticated;

revoke all on public.profile, public.skills, public.projects, public.certificates, public.admins, public.site_settings from anon, authenticated;

grant select on public.profile, public.skills, public.projects, public.certificates to anon, authenticated;
grant insert, update, delete on public.profile, public.skills, public.projects, public.certificates to authenticated;
grant select, insert, update, delete on public.site_settings to authenticated;
-- Tabel "admins": tidak ada akses dari browser sama sekali (kelola lewat Table Editor).
-- "admins": no browser access at all (manage it in the Table Editor).

-- ---------- 5. Row Level Security ----------

alter table public.profile enable row level security;
alter table public.skills enable row level security;
alter table public.projects enable row level security;
alter table public.certificates enable row level security;
alter table public.admins enable row level security;
alter table public.site_settings enable row level security;

-- Profil
drop policy if exists "profile_public_read" on public.profile;
create policy "profile_public_read" on public.profile for select to anon, authenticated using (true);
drop policy if exists "profile_admin_insert" on public.profile;
create policy "profile_admin_insert" on public.profile for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "profile_admin_update" on public.profile;
create policy "profile_admin_update" on public.profile for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "profile_admin_delete" on public.profile;
create policy "profile_admin_delete" on public.profile for delete to authenticated using ((select public.is_admin()));

-- Keahlian
drop policy if exists "skills_public_read" on public.skills;
create policy "skills_public_read" on public.skills for select to anon, authenticated using (published);
drop policy if exists "skills_admin_read" on public.skills;
create policy "skills_admin_read" on public.skills for select to authenticated using ((select public.is_admin()));
drop policy if exists "skills_admin_insert" on public.skills;
create policy "skills_admin_insert" on public.skills for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "skills_admin_update" on public.skills;
create policy "skills_admin_update" on public.skills for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "skills_admin_delete" on public.skills;
create policy "skills_admin_delete" on public.skills for delete to authenticated using ((select public.is_admin()));

-- Proyek
drop policy if exists "projects_public_read" on public.projects;
create policy "projects_public_read" on public.projects for select to anon, authenticated using (published);
drop policy if exists "projects_admin_read" on public.projects;
create policy "projects_admin_read" on public.projects for select to authenticated using ((select public.is_admin()));
drop policy if exists "projects_admin_insert" on public.projects;
create policy "projects_admin_insert" on public.projects for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "projects_admin_update" on public.projects;
create policy "projects_admin_update" on public.projects for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "projects_admin_delete" on public.projects;
create policy "projects_admin_delete" on public.projects for delete to authenticated using ((select public.is_admin()));

-- Sertifikat
drop policy if exists "certificates_public_read" on public.certificates;
create policy "certificates_public_read" on public.certificates for select to anon, authenticated using (published);
drop policy if exists "certificates_admin_read" on public.certificates;
create policy "certificates_admin_read" on public.certificates for select to authenticated using ((select public.is_admin()));
drop policy if exists "certificates_admin_insert" on public.certificates;
create policy "certificates_admin_insert" on public.certificates for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "certificates_admin_update" on public.certificates;
create policy "certificates_admin_update" on public.certificates for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "certificates_admin_delete" on public.certificates;
create policy "certificates_admin_delete" on public.certificates for delete to authenticated using ((select public.is_admin()));

-- Pengaturan situs (hanya admin) / Site settings (admin only)
drop policy if exists "site_settings_admin_read" on public.site_settings;
create policy "site_settings_admin_read" on public.site_settings for select to authenticated using ((select public.is_admin()));
drop policy if exists "site_settings_admin_insert" on public.site_settings;
create policy "site_settings_admin_insert" on public.site_settings for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "site_settings_admin_update" on public.site_settings;
create policy "site_settings_admin_update" on public.site_settings for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "site_settings_admin_delete" on public.site_settings;
create policy "site_settings_admin_delete" on public.site_settings for delete to authenticated using ((select public.is_admin()));

-- "admins": RLS aktif tanpa policy = tidak bisa diakses dari browser / RLS on, no policies = closed.

-- ---------- 6. Storage (gambar & CV) ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio', 'portfolio', true, 10485760,
        array['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portfolio_public_read" on storage.objects;
create policy "portfolio_public_read" on storage.objects for select to public using (bucket_id = 'portfolio');
drop policy if exists "portfolio_admin_insert" on storage.objects;
create policy "portfolio_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and (select public.is_admin()));
drop policy if exists "portfolio_admin_update" on storage.objects;
create policy "portfolio_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'portfolio' and (select public.is_admin()))
  with check (bucket_id = 'portfolio' and (select public.is_admin()));
drop policy if exists "portfolio_admin_delete" on storage.objects;
create policy "portfolio_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and (select public.is_admin()));

-- ---------- 7. Admin ----------
-- GANTI dengan email yang Anda pakai untuk login admin (boleh tambah lebih dari satu baris).
-- CHANGE this to the email you log in with (you may add more rows).
insert into public.admins (email) values ('achmadihwan0404@gmail.com') on conflict do nothing;

-- ---------- 8. Data awal / Seed data (dari situs lama; tidak menimpa data yang sudah ada) ----------

insert into public.profile (id, name, alternate_names, role_en, role_id, headline_en, headline_id, summary_en, summary_id, bio_en, bio_id, education_en, education_id, highlights_en, highlights_id, location, email, whatsapp, github, linkedin, instagram, cv_url, photo_url, photo_alt_url, available)
values (1, 'Achmad Ikwanul Mushthofa', array['Achmad Ikwanul', 'Achmad Mushthofa', 'Achmad Ikhwanul Mushthofa', 'Ahmad Ikwanul Mushthofa', 'Achmad Ikwanul Musthofa', 'Achmad Ikwanul Mustofa']::text[],
  'Full-Stack Developer', 'Full-Stack Developer',
  'Building Digital Experiences', 'Membangun Pengalaman Digital',
  'Information Systems student and developer focused on building modern web and mobile applications with clean architecture and practical solutions.', 'Mahasiswa Sistem Informasi dan developer yang berfokus membangun aplikasi web dan mobile modern dengan arsitektur yang rapi dan solusi yang praktis.',
  'I am an Information Systems student and developer who enjoys turning ideas into practical digital products. My current focus is modern web and mobile development with clean, maintainable architecture.', 'Saya adalah mahasiswa Sistem Informasi dan developer yang senang mengubah ide menjadi produk digital yang praktis. Saat ini saya berfokus pada pengembangan web dan mobile modern dengan arsitektur yang bersih dan mudah dikembangkan.',
  'Information Systems · Universitas Terbuka', 'Sistem Informasi · Universitas Terbuka',
  array['Responsive web applications', 'Mobile application development', 'REST API & database integration', 'Clean and maintainable code']::text[], array['Aplikasi web responsif', 'Pengembangan aplikasi mobile', 'REST API & integrasi database', 'Kode yang bersih dan mudah dikembangkan']::text[],
  'Jakarta, Indonesia', 'achmadihwan0404@gmail.com', '6281236168804', 'https://github.com/Achmad-ikwanul-mushthofa', 'https://www.linkedin.com/in/achmadikwanulmushthofa/', '',
  '/CV_Achmad-Ikwanul-Mushthofa_Fullstack-Developer.pdf', '/images/achmad-ikwanul-mushthofa.webp', '/images/achmad-ikwanul-mushthofa-2.webp', true)
on conflict do nothing;

insert into public.skills (id, name, icon, category, sort_order) values
  ('skill-react', 'React JS', 'react', 'frontend', 0),
  ('skill-typescript', 'TypeScript', 'typescript', 'frontend', 1),
  ('skill-javascript', 'JavaScript', 'javascript', 'frontend', 2),
  ('skill-tailwind', 'Tailwind CSS', 'tailwind', 'frontend', 3),
  ('skill-react-native', 'React Native', 'reactnative', 'mobile', 4),
  ('skill-node', 'Node.js', 'nodejs', 'backend', 5),
  ('skill-express', 'Express.js', 'express', 'backend', 6),
  ('skill-rest-api', 'REST API', 'api', 'backend', 7),
  ('skill-postgresql', 'PostgreSQL', 'postgresql', 'database', 8),
  ('skill-mysql', 'MySQL', 'mysql', 'database', 9),
  ('skill-prisma', 'Prisma', 'prisma', 'database', 10),
  ('skill-git', 'Git & GitHub', 'github', 'tools', 11)
on conflict do nothing;

insert into public.projects (id, slug, title_en, title_id, category_en, category_id, description_en, description_id, image_url, tech, live_url, github_url, year, featured, sort_order) values
  ('project-restoinapp', 'restoinapp', 'RestoinApp', 'RestoinApp', 'Restaurant Ordering System', 'Sistem Pemesanan Restoran',
   'QR-based restaurant ordering platform with table sessions, menu, ordering, payment flow and admin monitoring.',
   'Platform pemesanan restoran berbasis QR dengan sesi meja, menu, pemesanan, alur pembayaran, dan monitoring admin.',
   '/projects/restoinapp.webp', array['React', 'React Native', 'Node.js', 'Express.js', 'PostgreSQL', 'Prisma', 'Midtrans']::text[], '', 'https://github.com/Achmad-ikwanul-mushthofa/customer-resto', '', true, 0),
  ('project-watchlist', 'watchlist', 'Watchlist', 'Aplikasi Watchlist Pribadi', 'Personal Movie & Series Tracker', 'Pengelola Film, Series & Anime',
   'A personal watchlist application for managing movies, series, and anime. Includes search functionality, show management, detailed views, and episode tracking with local storage.',
   'Aplikasi untuk mengelola daftar tontonan film, series, dan anime. Dilengkapi fitur pencarian, penambahan dan pengelolaan tontonan, halaman detail, serta pencatatan episode menggunakan local storage.',
   '/projects/watchlist.webp', array['React', 'TypeScript', 'Tailwind CSS', 'React Router', 'LocalStorage']::text[], '', 'https://github.com/Achmad-ikwanul-mushthofa/project2-dw', '', false, 1),
  ('project-portfolio', 'portfolio-3d', 'Interactive 3D Portfolio', 'Portofolio Interaktif 3D', 'Personal Portfolio Website', 'Website Portofolio Pribadi',
   'This website: an explorable 3D bedroom where projects live in the wardrobe and certificates hang in the wall album. Content is managed through a Supabase-powered admin panel, and every page is prerendered for SEO.',
   'Website ini: kamar 3D yang bisa dijelajahi, dengan proyek tersimpan di lemari dan sertifikat di album dinding. Konten dikelola lewat panel admin berbasis Supabase, dan setiap halaman di-prerender untuk SEO.',
   '/projects/portfolio.webp', array['React', 'TypeScript', 'Three.js', 'React Three Fiber', 'Tailwind CSS', 'Supabase']::text[], 'https://www.achmadikwanul.my.id/', '', '2026', true, 2)
on conflict do nothing;

insert into public.certificates (id, slug, title_en, title_id, issuer, year, image_url, credential_url, credential_id, sort_order) values
  ('cert-dumbways', 'dumbways-fullstack-developer', 'Fullstack Developer Bootcamp', 'Bootcamp Fullstack Developer', 'DumbWays.id', '2026', '/certificates/dumbways-fullstack.webp', 'https://dumbways.id/certificate?u=6a64de86facdd90037743a3c', '', 0),
  ('cert-freecodecamp', 'freecodecamp-responsive-web-design', 'Responsive Web Design', 'Responsive Web Design', 'freeCodeCamp', '2026', '/certificates/freecodecamp-responsive-web-design.webp', 'https://www.freecodecamp.org/certification/achmad-ikwanul-mushthofa/responsive-web-design-v9', '', 1),
  ('cert-dicoding', 'dicoding-dasar-pemrograman-web', 'Basic Web Programming', 'Belajar Dasar Pemrograman Web', 'Dicoding', '2026', '/certificates/dicoding-dasar-pemrograman-web.webp', 'https://www.dicoding.com/certificates/RVZK0O59QZD5', 'RVZK0O59QZD5', 2),
  ('cert-dta-web', 'dta-assistant-web-developer', 'Assistant Web Developer', 'Assistant Web Developer', 'Digital Talent Academy', '2026', '/certificates/dta-assistant-web-developer.webp', 'https://drive.google.com/file/d/1pMeZ6xGkVy1y5qNLVwGwF-4phqX7WmM5/view?usp=sharing', '', 3),
  ('cert-dts-konsep', 'dts-konsep-pemrograman', 'Programming Concepts', 'Konsep Pemrograman', 'Digital Talent Scholarship', '2026', '/certificates/dts-konsep-pemrograman.webp', 'https://drive.google.com/file/d/1RY-VI9lxJtGB1OUm04GO6c4Tttg1Ndny/view?usp=sharing', '', 4),
  ('cert-dts-datascience', 'dts-aplikasi-data-science', 'Data Science Applications', 'Aplikasi Data Science', 'Digital Talent Scholarship', '2026', '/certificates/dts-aplikasi-data-science.webp', 'https://drive.google.com/file/d/1APif2ZkBnCikKFyAPsWngwEIYLENAGaL/view?usp=sharing', '', 5)
on conflict do nothing;

-- ---------- 9. Album foto / Photo album (bingkai emas di meja samping kasur) ----------

create table if not exists public.photos (
  id text primary key default gen_random_uuid()::text,
  image_url text not null default '',
  caption_en text not null default '',
  caption_id text not null default '',
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_updated_at on public.photos;
create trigger set_updated_at before update on public.photos for each row execute function public.set_updated_at();

revoke all on public.photos from anon, authenticated;
grant select on public.photos to anon, authenticated;
grant insert, update, delete on public.photos to authenticated;

alter table public.photos enable row level security;

drop policy if exists "photos_public_read" on public.photos;
create policy "photos_public_read" on public.photos for select to anon, authenticated using (published);
drop policy if exists "photos_admin_read" on public.photos;
create policy "photos_admin_read" on public.photos for select to authenticated using ((select public.is_admin()));
drop policy if exists "photos_admin_insert" on public.photos;
create policy "photos_admin_insert" on public.photos for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "photos_admin_update" on public.photos;
create policy "photos_admin_update" on public.photos for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "photos_admin_delete" on public.photos;
create policy "photos_admin_delete" on public.photos for delete to authenticated using ((select public.is_admin()));

insert into public.photos (id, image_url, sort_order) values
  ('photo-1', '/images/achmad-ikwanul-mushthofa-2.webp', 0),
  ('photo-2', '/images/achmad-ikwanul-mushthofa.webp', 1)
on conflict do nothing;

-- ---------- 10. Selesai / Done ----------
-- Cek: select public.is_admin();  (saat login sebagai admin hasilnya true)
