import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/jetbrains-mono/400.css";
import "./index.css";

import App from "./App";
import { getInitialContent } from "./content/ContentProvider";
import { detectInitialLang } from "./i18n/LanguageProvider";
import { useRoom } from "./store/useRoom";
import { isQaMode } from "./lib/env";

if (import.meta.env.DEV || isQaMode()) {
  // Lets automated QA (scripts / Playwright) drive the room: window.__ROOM_STORE__.getState().openWardrobe()
  window.__ROOM_STORE__ = useRoom;
}

const container = document.getElementById("root")!;

// The prerendered (SEO) markup inside #root is replaced by the live app.
createRoot(container).render(
  <StrictMode>
    <App initialContent={getInitialContent()} initialLang={detectInitialLang()} />
  </StrictMode>,
);

window.__APP_BOOTED__ = true;
document.documentElement.classList.add("app-booted");
