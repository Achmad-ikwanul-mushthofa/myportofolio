/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SITE_URL?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_GOOGLE_SITE_VERIFICATION?: string;
  readonly VITE_BING_SITE_VERIFICATION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface Window {
  /** Content snapshot injected by scripts/prerender.mjs at build time. */
  __CONTENT__?: import("./content/types").SiteContent;
  /** Set by main.tsx once React has mounted (used by the boot fallback timer in index.html). */
  __APP_BOOTED__?: boolean;
  /** Room store exposed for automated QA screenshots (only with ?qa=1 or in dev). */
  __ROOM_STORE__?: unknown;
}
