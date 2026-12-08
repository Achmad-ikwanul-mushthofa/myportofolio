import raw from "./default-content.json";
import type { SiteContent } from "./types";

/**
 * Bundled fallback content (the original portfolio data).
 * Used when Supabase is not configured/unreachable and as the base for seeding the database.
 */
export const defaultContent: SiteContent = raw as SiteContent;
