-- =====================================================================================
-- Album foto (bingkai emas di meja samping kasur)  |  Photo album (gold frame on the nightstand)
-- =====================================================================================
-- Untuk database yang SUDAH dibuat dengan schema.sql sebelum fitur album ada.
-- For databases created with schema.sql before the album existed.
--   Supabase -> SQL Editor -> New query -> tempel seluruh isi file ini -> Run.
--   Aman dijalankan berulang kali; foto yang sudah Anda ubah tidak ditimpa.
--   Safe to re-run; photos you already edited are never overwritten.
-- =====================================================================================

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
