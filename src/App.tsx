import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "react-hot-toast";

import type { Lang, SiteContent } from "./content/types";
import { ContentProvider, useContent } from "./content/ContentProvider";
import { LanguageProvider, useLang } from "./i18n/LanguageProvider";
import { useRoom } from "./store/useRoom";
import { hasWebGL } from "./lib/env";
import { ErrorBoundary } from "./lib/ErrorBoundary";
import Overlay from "./ui/Overlay";
import ClassicView from "./ui/ClassicView";

// three.js + the whole room are code-split: the text content and loading screen paint first.
const RoomExperience = lazy(() => import("./room/RoomExperience"));

export default function App({ initialContent, initialLang }: { initialContent: SiteContent; initialLang: Lang }) {
  return (
    <LanguageProvider initialLang={initialLang}>
      <ContentProvider initial={initialContent}>
        <Shell />
        <Toaster
          position="bottom-center"
          toastOptions={{
            duration: 3200,
            className: "app-toast",
          }}
        />
      </ContentProvider>
    </LanguageProvider>
  );
}

function Shell() {
  const content = useContent();
  const { lang, t, toggleLang } = useLang();
  const classic = useRoom((s) => s.classic);
  const setClassic = useRoom((s) => s.setClassic);
  const webgl = typeof window !== "undefined" && hasWebGL();

  // Remove the static boot loader from index.html once React has painted its own UI.
  useEffect(() => {
    const el = document.getElementById("boot-loader");
    if (!el) return;
    el.classList.add("boot-loader--hide");
    const timer = window.setTimeout(() => el.remove(), 700);
    return () => window.clearTimeout(timer);
  }, []);

  // No WebGL → the text version is the experience.
  useEffect(() => {
    if (!webgl) setClassic(true);
  }, [webgl, setClassic]);

  if (classic || !webgl) {
    return (
      <ClassicView
        content={content}
        lang={lang}
        variant="page"
        onToggleLang={toggleLang}
        onEnterRoom={webgl ? () => setClassic(false) : undefined}
      />
    );
  }

  return (
    <>
      <a
        href="#text-version"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          setClassic(true);
        }}
      >
        {t.meta.skipToText}
      </a>

      <ErrorBoundary
        fallback={null}
        onError={() => {
          // WebGL context failures etc. → fall back to the text version.
          setClassic(true);
        }}
      >
        <Suspense fallback={null}>
          <RoomExperience />
        </Suspense>
      </ErrorBoundary>

      <Overlay />

      {/* Full content as accessible text for screen readers and search engines (visually hidden). */}
      <ClassicView content={content} lang={lang} variant="hidden" />
    </>
  );
}
