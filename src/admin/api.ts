/**
 * Data access for the admin panel. Two implementations share one interface:
 *  - Supabase (production): auth + Postgres (RLS: only emails in the `admins` table can write) + Storage.
 *  - Demo (dev only, /admin/?demo=1): in-memory copy of the bundled content, nothing is saved.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "../content/fetchContent";
import { defaultContent } from "../content/defaultContent";
import { STORAGE_BUCKET, type DbCertificateRow, type DbPhotoRow, type DbProfileRow, type DbProjectRow, type DbSkillRow } from "../content/db";

export type Table = "projects" | "certificates" | "skills" | "photos";
export type RowOf<T extends Table> = T extends "projects"
  ? DbProjectRow
  : T extends "certificates"
    ? DbCertificateRow
    : T extends "photos"
      ? DbPhotoRow
      : DbSkillRow;
export type AnyRow = DbProjectRow | DbCertificateRow | DbSkillRow | DbPhotoRow;

export interface AdminApi {
  mode: "supabase" | "demo";
  currentEmail(): Promise<string | null>;
  /** Fires on sign-in/out and when the visitor arrives through a password-recovery link. */
  onAuthChange(cb: (event: "signed-in" | "signed-out" | "recovery", email: string | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  sendReset(email: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  isAdmin(): Promise<boolean>;
  list<T extends Table>(table: T): Promise<RowOf<T>[]>;
  insert<T extends Table>(table: T, row: Partial<RowOf<T>>): Promise<RowOf<T>>;
  update<T extends Table>(table: T, id: string, patch: Partial<RowOf<T>>): Promise<RowOf<T>>;
  remove(table: Table, id: string): Promise<void>;
  getProfile(): Promise<DbProfileRow | null>;
  saveProfile(row: Partial<DbProfileRow>): Promise<DbProfileRow>;
  /** Upload a file to Storage and return its public URL. */
  upload(folder: string, file: Blob, ext: string): Promise<string>;
  getSetting(key: string): Promise<string>;
  setSetting(key: string, value: string): Promise<void>;
}

function fail(error: { message: string } | null | undefined): void {
  if (error) throw new Error(error.message);
}

function randomName(ext: string) {
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${id}.${ext}`;
}

export function createSupabaseApi(): AdminApi | null {
  const env = getSupabaseEnv();
  if (!env) return null;
  const sb: SupabaseClient = createClient(env.url, env.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "achmad-admin-auth" },
  });
  const ORDER = { ascending: true } as const;
  return {
    mode: "supabase",
    async currentEmail() {
      const { data } = await sb.auth.getSession();
      return data.session?.user.email ?? null;
    },
    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange((event, session) => {
        const email = session?.user.email ?? null;
        if (event === "PASSWORD_RECOVERY") cb("recovery", email);
        else if (event === "SIGNED_OUT") cb("signed-out", null);
        else if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") cb(email ? "signed-in" : "signed-out", email);
      });
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      fail(error);
    },
    async signOut() {
      await sb.auth.signOut();
    },
    async sendReset(email) {
      const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin/` });
      fail(error);
    },
    async updatePassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      fail(error);
    },
    async isAdmin() {
      const { data, error } = await sb.rpc("is_admin");
      fail(error);
      return data === true;
    },
    async list(table) {
      const { data, error } = await sb.from(table).select("*").order("sort_order", ORDER).order("created_at", ORDER);
      fail(error);
      return (data ?? []) as never;
    },
    async insert(table, row) {
      const { data, error } = await sb.from(table).insert(row as never).select().single();
      fail(error);
      return data as never;
    },
    async update(table, id, patch) {
      const { data, error } = await sb.from(table).update(patch as never).eq("id", id).select().single();
      fail(error);
      return data as never;
    },
    async remove(table, id) {
      const { error } = await sb.from(table).delete().eq("id", id);
      fail(error);
    },
    async getProfile() {
      const { data, error } = await sb.from("profile").select("*").eq("id", 1).maybeSingle();
      fail(error);
      return (data as DbProfileRow | null) ?? null;
    },
    async saveProfile(row) {
      const { data, error } = await sb.from("profile").upsert({ ...row, id: 1 } as never).select().single();
      fail(error);
      return data as DbProfileRow;
    },
    async upload(folder, file, ext) {
      const path = `${folder}/${randomName(ext)}`;
      const { error } = await sb.storage.from(STORAGE_BUCKET).upload(path, file, { contentType: file.type || undefined, cacheControl: "31536000", upsert: false });
      fail(error);
      return sb.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
    },
    async getSetting(key) {
      const { data, error } = await sb.from("site_settings").select("value").eq("key", key).maybeSingle();
      fail(error);
      return (data as { value: string } | null)?.value ?? "";
    },
    async setSetting(key, value) {
      const { error } = await sb.from("site_settings").upsert({ key, value } as never);
      fail(error);
    },
  };
}

/** In-memory API for trying the admin panel locally without a database (dev only). */
export function createDemoApi(): AdminApi {
  const now = () => new Date().toISOString();
  const c = defaultContent;
  const p = c.profile;
  let email: string | null = null;
  const listeners = new Set<(e: "signed-in" | "signed-out" | "recovery", email: string | null) => void>();
  let profile: DbProfileRow = {
    id: 1,
    name: p.name,
    alternate_names: p.alternateNames,
    role_en: p.role.en,
    role_id: p.role.id,
    headline_en: p.headline.en,
    headline_id: p.headline.id,
    summary_en: p.summary.en,
    summary_id: p.summary.id,
    bio_en: p.bio.en,
    bio_id: p.bio.id,
    education_en: p.education.en,
    education_id: p.education.id,
    highlights_en: p.highlights.en,
    highlights_id: p.highlights.id,
    location: p.location,
    email: p.email,
    whatsapp: p.whatsapp,
    github: p.github,
    linkedin: p.linkedin,
    instagram: p.instagram,
    cv_url: p.cvUrl,
    photo_url: p.photoUrl,
    photo_alt_url: p.photoAltUrl,
    available: p.available,
    updated_at: now(),
  };
  const db: { [K in Table]: RowOf<K>[] } = {
    projects: c.projects.map((x, i) => ({
      id: x.id,
      slug: x.slug,
      title_en: x.title.en,
      title_id: x.title.id,
      category_en: x.category.en,
      category_id: x.category.id,
      description_en: x.description.en,
      description_id: x.description.id,
      image_url: x.image,
      tech: x.tech,
      live_url: x.liveUrl,
      github_url: x.githubUrl,
      year: x.year,
      featured: x.featured,
      sort_order: i,
      published: true,
      created_at: now(),
      updated_at: now(),
    })),
    certificates: c.certificates.map((x, i) => ({
      id: x.id,
      slug: x.slug,
      title_en: x.title.en,
      title_id: x.title.id,
      issuer: x.issuer,
      year: x.year,
      image_url: x.image,
      credential_url: x.credentialUrl,
      credential_id: x.credentialId,
      sort_order: i,
      published: true,
      created_at: now(),
      updated_at: now(),
    })),
    skills: c.skills.map((x, i) => ({ id: x.id, name: x.name, icon: x.icon, category: x.category, sort_order: i, published: true, created_at: now(), updated_at: now() })),
    photos: c.photos.map((x, i) => ({ id: x.id, image_url: x.image, caption_en: x.caption.en, caption_id: x.caption.id, sort_order: i, published: true, created_at: now(), updated_at: now() })),
  };
  const settings = new Map<string, string>();
  const delay = () => new Promise((r) => setTimeout(r, 250));
  const emit = (e: "signed-in" | "signed-out" | "recovery") => listeners.forEach((l) => l(e, email));
  return {
    mode: "demo",
    async currentEmail() {
      return email;
    },
    onAuthChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    async signIn(e) {
      await delay();
      email = e.trim() || "demo@example.com";
      emit("signed-in");
    },
    async signOut() {
      email = null;
      emit("signed-out");
    },
    async sendReset() {
      await delay();
    },
    async updatePassword() {
      await delay();
    },
    async isAdmin() {
      return true;
    },
    async list(table) {
      await delay();
      return [...db[table]].sort((a, b) => a.sort_order - b.sort_order) as never;
    },
    async insert(table, row) {
      await delay();
      const full = { id: `${table}-${Date.now().toString(36)}`, created_at: now(), updated_at: now(), published: true, sort_order: db[table].length, ...row } as never;
      (db[table] as AnyRow[]).push(full);
      return full;
    },
    async update(table, id, patch) {
      await delay();
      const list = db[table] as AnyRow[];
      const i = list.findIndex((r) => r.id === id);
      if (i < 0) throw new Error("Data tidak ditemukan");
      list[i] = { ...list[i], ...patch, updated_at: now() } as AnyRow;
      return list[i] as never;
    },
    async remove(table, id) {
      await delay();
      (db as Record<Table, AnyRow[]>)[table] = (db[table] as AnyRow[]).filter((r) => r.id !== id);
    },
    async getProfile() {
      return profile;
    },
    async saveProfile(row) {
      await delay();
      profile = { ...profile, ...row, id: 1, updated_at: now() };
      return profile;
    },
    async upload(_folder, file) {
      await delay();
      return URL.createObjectURL(file);
    },
    async getSetting(key) {
      return settings.get(key) ?? "";
    },
    async setSetting(key, value) {
      settings.set(key, value);
    },
  };
}

/** Resize + re-encode an image in the browser (WebP when supported, else JPEG). */
export async function compressImage(file: File, maxSize = 1600, quality = 0.85): Promise<{ blob: Blob; ext: string }> {
  if (file.type === "image/svg+xml" || file.type === "image/gif") return { blob: file, ext: file.type === "image/gif" ? "gif" : "svg" };
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const webp = await encode("image/webp");
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp" };
  const jpeg = await encode("image/jpeg");
  if (!jpeg) throw new Error("Gagal memproses gambar");
  return { blob: jpeg, ext: "jpg" };
}
