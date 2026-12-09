/**
 * Content model shared by the public site, the admin panel and the build-time prerenderer.
 * All user-editable content lives in Supabase (see supabase/schema.sql) and falls back to
 * src/content/default-content.json when Supabase is not configured or unreachable.
 */

export type Lang = "en" | "id";
export const LANGS: readonly Lang[] = ["en", "id"];

/** Text in both languages. `id` may be empty — consumers fall back to `en` (see localize.ts). */
export interface Localized {
  en: string;
  id: string;
}

export interface LocalizedList {
  en: string[];
  id: string[];
}

export type SkillCategory = "frontend" | "backend" | "database" | "mobile" | "tools";
export const SKILL_CATEGORIES: readonly SkillCategory[] = [
  "frontend",
  "backend",
  "database",
  "mobile",
  "tools",
];

export interface Profile {
  name: string;
  /** Spelling variants of the name, used for SEO (JSON-LD alternateName). */
  alternateNames: string[];
  role: Localized;
  /** Short hero headline, e.g. "Building Digital Experiences". */
  headline: Localized;
  /** One–two sentence summary (hero text + meta description). */
  summary: Localized;
  /** Longer "about me" paragraph. */
  bio: Localized;
  education: Localized;
  /** Short bullet points shown in the About section. */
  highlights: LocalizedList;
  location: string;
  email: string;
  /** WhatsApp number in international format, digits only (e.g. 6281236168804). */
  whatsapp: string;
  github: string;
  linkedin: string;
  instagram: string;
  /** CV / résumé PDF URL (relative to the site or absolute). */
  cvUrl: string;
  photoUrl: string;
  photoAltUrl: string;
  /** "Open to work" badge. */
  available: boolean;
}

export interface Skill {
  id: string;
  name: string;
  /** Key of src/ui/icons.tsx SKILL_ICONS (unknown keys render a generic code icon). */
  icon: string;
  category: SkillCategory;
}

export interface Project {
  id: string;
  slug: string;
  title: Localized;
  category: Localized;
  description: Localized;
  /** Screenshot URL (relative to the site, or absolute e.g. Supabase Storage). May be "". */
  image: string;
  tech: string[];
  /** Live demo URL. "" when there is none. */
  liveUrl: string;
  /** Source code URL. "" when private. */
  githubUrl: string;
  year: string;
  featured: boolean;
}

export interface Certificate {
  id: string;
  slug: string;
  title: Localized;
  issuer: string;
  year: string;
  /** Certificate image URL. May be "". */
  image: string;
  /** Verification link. "" when there is none. */
  credentialUrl: string;
  credentialId: string;
}

/** A photo in the personal album (opened from the gold frame on the nightstand). */
export interface Photo {
  id: string;
  image: string;
  /** Optional caption. */
  caption: Localized;
}

export interface SiteContent {
  profile: Profile;
  skills: Skill[];
  projects: Project[];
  certificates: Certificate[];
  photos: Photo[];
  /** ISO timestamp of the newest change. */
  updatedAt: string;
  /** Where this content came from. */
  source: "default" | "snapshot" | "live";
}
