import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { SiteContent } from "./types";
import { defaultContent } from "./defaultContent";
import { fetchLiveContent, isSupabaseConfigured } from "./fetchContent";

export type ContentStatus = "static" | "loading" | "live" | "error";

interface ContentContextValue {
  content: SiteContent;
  status: ContentStatus;
}

const ContentContext = createContext<ContentContextValue | null>(null);

/** Snapshot injected by the prerenderer (fast first paint), else the bundled default content. */
export function getInitialContent(): SiteContent {
  if (typeof window !== "undefined" && window.__CONTENT__ && window.__CONTENT__.profile) {
    return { ...window.__CONTENT__, source: "snapshot" };
  }
  return defaultContent;
}

/**
 * Provides site content. Starts with `initial` (snapshot/default) and, when Supabase is configured,
 * refreshes from the database in the background (stale-while-revalidate). On any error the
 * initial content stays, so the site never breaks if the database is paused or offline.
 */
export function ContentProvider({ initial, children }: { initial: SiteContent; children: ReactNode }) {
  const [state, setState] = useState<ContentContextValue>({ content: initial, status: "static" });

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const controller = new AbortController();
    setState((prev) => ({ ...prev, status: "loading" }));
    fetchLiveContent({ fallback: initial, signal: controller.signal })
      .then((content) => setState({ content, status: "live" }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        console.warn("[content] using bundled content:", err);
        setState((prev) => ({ ...prev, status: "error" }));
      });
    return () => controller.abort();
  }, [initial]);

  return <ContentContext.Provider value={state}>{children}</ContentContext.Provider>;
}

export function useContent(): SiteContent {
  const ctx = useContext(ContentContext);
  return ctx ? ctx.content : defaultContent;
}

export function useContentStatus(): ContentStatus {
  const ctx = useContext(ContentContext);
  return ctx ? ctx.status : "static";
}
