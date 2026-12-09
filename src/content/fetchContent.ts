/**
 * Isomorphic (browser + Node) content loader using Supabase's REST API (PostgREST) with plain fetch.
 * Used by the public site at runtime (ContentProvider) and by the prerenderer at build time.
 * The public site deliberately does NOT bundle supabase-js (only the admin panel does).
 */
import type { SiteContent } from "./types";
import {
  mapCertificateRow,
  mapPhotoRow,
  mapProfileRow,
  mapProjectRow,
  mapSkillRow,
  type DbCertificateRow,
  type DbPhotoRow,
  type DbProfileRow,
  type DbProjectRow,
  type DbSkillRow,
} from "./db";

export interface SupabaseEnv {
  url: string;
  key: string;
}

/** Supabase settings baked in at build time (VITE_* env vars). Returns null when not configured. */
export function getSupabaseEnv(): SupabaseEnv | null {
  const url = (import.meta.env.VITE_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
  const key = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();
  if (!url || !key || !/^https?:\/\//.test(url)) return null;
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

function headers(key: string): Record<string, string> {
  // New publishable keys (sb_publishable_...) must only be sent in the `apikey` header.
  // Legacy anon keys are JWTs ("eyJ...") and are also accepted as a Bearer token.
  const h: Record<string, string> = { apikey: key, Accept: "application/json" };
  if (key.startsWith("eyJ")) h.Authorization = `Bearer ${key}`;
  return h;
}

async function getRows<T>(env: SupabaseEnv, path: string, signal?: AbortSignal): Promise<T[]> {
  const res = await fetch(`${env.url}/rest/v1/${path}`, { headers: headers(env.key), signal });
  if (!res.ok) {
    throw new Error(`Supabase ${path.split("?")[0]} → HTTP ${res.status}`);
  }
  return (await res.json()) as T[];
}

const ORDER = "order=sort_order.asc,created_at.asc";

export interface FetchContentOptions {
  /** Content used for anything the database does not provide (e.g. a missing profile row). */
  fallback: SiteContent;
  env?: SupabaseEnv | null;
  signal?: AbortSignal;
}

/** Load published content from Supabase. Throws when Supabase is not configured or a request fails. */
export async function fetchLiveContent({ fallback, env, signal }: FetchContentOptions): Promise<SiteContent> {
  const cfg = env === undefined ? getSupabaseEnv() : env;
  if (!cfg) throw new Error("Supabase is not configured");

  const [profiles, skills, projects, certificates, photos] = await Promise.all([
    getRows<DbProfileRow>(cfg, "profile?select=*&id=eq.1", signal),
    getRows<DbSkillRow>(cfg, `skills?select=*&published=eq.true&${ORDER}`, signal),
    getRows<DbProjectRow>(cfg, `projects?select=*&published=eq.true&${ORDER}`, signal),
    getRows<DbCertificateRow>(cfg, `certificates?select=*&published=eq.true&${ORDER}`, signal),
    // The album table was added later (supabase/album.sql): if it does not exist yet, keep the fallback photos.
    getRows<DbPhotoRow>(cfg, `photos?select=*&published=eq.true&${ORDER}`, signal).catch(() => null),
  ]);

  const stamps = [
    ...profiles.map((r) => r.updated_at),
    ...skills.map((r) => r.updated_at),
    ...projects.map((r) => r.updated_at),
    ...certificates.map((r) => r.updated_at),
    ...(photos ?? []).map((r) => r.updated_at),
  ]
    .filter(Boolean)
    .map((t) => Date.parse(t))
    .filter((n) => !Number.isNaN(n));

  return {
    profile: profiles[0] ? mapProfileRow(profiles[0]) : fallback.profile,
    skills: skills.map(mapSkillRow),
    projects: projects.map(mapProjectRow),
    certificates: certificates.map(mapCertificateRow),
    photos: photos ? photos.map(mapPhotoRow) : fallback.photos,
    updatedAt: stamps.length ? new Date(Math.max(...stamps)).toISOString() : fallback.updatedAt,
    source: "live",
  };
}
