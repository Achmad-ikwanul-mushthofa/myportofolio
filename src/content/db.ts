/**
 * Database row types (Supabase / PostgreSQL, snake_case) and mappers to the app content model.
 * Must stay in sync with supabase/schema.sql.
 */
import type { Certificate, Photo, Profile, Project, Skill, SkillCategory } from "./types";
import { SKILL_CATEGORIES } from "./types";

export const STORAGE_BUCKET = "portfolio";

export interface DbProfileRow {
  id: number;
  name: string;
  alternate_names: string[] | null;
  role_en: string;
  role_id: string;
  headline_en: string;
  headline_id: string;
  summary_en: string;
  summary_id: string;
  bio_en: string;
  bio_id: string;
  education_en: string;
  education_id: string;
  highlights_en: string[] | null;
  highlights_id: string[] | null;
  location: string;
  email: string;
  whatsapp: string;
  github: string;
  linkedin: string;
  instagram: string;
  cv_url: string;
  photo_url: string;
  photo_alt_url: string;
  available: boolean;
  updated_at: string;
}

export interface DbSkillRow {
  id: string;
  name: string;
  icon: string;
  category: string;
  sort_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbProjectRow {
  id: string;
  slug: string;
  title_en: string;
  title_id: string;
  category_en: string;
  category_id: string;
  description_en: string;
  description_id: string;
  image_url: string;
  tech: string[] | null;
  live_url: string;
  github_url: string;
  year: string;
  featured: boolean;
  sort_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbCertificateRow {
  id: string;
  slug: string;
  title_en: string;
  title_id: string;
  issuer: string;
  year: string;
  image_url: string;
  credential_url: string;
  credential_id: string;
  sort_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbPhotoRow {
  id: string;
  image_url: string;
  caption_en: string;
  caption_id: string;
  sort_order: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

const s = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(s).filter((x) => x.length > 0) : []);

export function mapProfileRow(r: DbProfileRow): Profile {
  return {
    name: s(r.name),
    alternateNames: arr(r.alternate_names),
    role: { en: s(r.role_en), id: s(r.role_id) },
    headline: { en: s(r.headline_en), id: s(r.headline_id) },
    summary: { en: s(r.summary_en), id: s(r.summary_id) },
    bio: { en: s(r.bio_en), id: s(r.bio_id) },
    education: { en: s(r.education_en), id: s(r.education_id) },
    highlights: { en: arr(r.highlights_en), id: arr(r.highlights_id) },
    location: s(r.location),
    email: s(r.email),
    whatsapp: s(r.whatsapp),
    github: s(r.github),
    linkedin: s(r.linkedin),
    instagram: s(r.instagram),
    cvUrl: s(r.cv_url),
    photoUrl: s(r.photo_url),
    photoAltUrl: s(r.photo_alt_url),
    available: Boolean(r.available),
  };
}

export function mapSkillRow(r: DbSkillRow): Skill {
  const category = (SKILL_CATEGORIES as readonly string[]).includes(r.category)
    ? (r.category as SkillCategory)
    : "tools";
  return { id: s(r.id), name: s(r.name), icon: s(r.icon) || "code", category };
}

export function mapProjectRow(r: DbProjectRow): Project {
  return {
    id: s(r.id),
    slug: s(r.slug),
    title: { en: s(r.title_en), id: s(r.title_id) },
    category: { en: s(r.category_en), id: s(r.category_id) },
    description: { en: s(r.description_en), id: s(r.description_id) },
    image: s(r.image_url),
    tech: arr(r.tech),
    liveUrl: s(r.live_url),
    githubUrl: s(r.github_url),
    year: s(r.year),
    featured: Boolean(r.featured),
  };
}

export function mapCertificateRow(r: DbCertificateRow): Certificate {
  return {
    id: s(r.id),
    slug: s(r.slug),
    title: { en: s(r.title_en), id: s(r.title_id) },
    issuer: s(r.issuer),
    year: s(r.year),
    image: s(r.image_url),
    credentialUrl: s(r.credential_url),
    credentialId: s(r.credential_id),
  };
}

export function mapPhotoRow(r: DbPhotoRow): Photo {
  return { id: s(r.id), image: s(r.image_url), caption: { en: s(r.caption_en), id: s(r.caption_id) } };
}

/** URL-safe slug from free text ("Belajar Dasar Web!" → "belajar-dasar-web"). */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
