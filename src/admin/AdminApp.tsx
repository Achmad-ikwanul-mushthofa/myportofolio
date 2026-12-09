/** Admin panel: login → manage projects, certificates, skills, profile and settings. Indonesian UI. */
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import toast, { Toaster } from "react-hot-toast";
import { LuArchive, LuAward, LuExternalLink, LuImages, LuLayers, LuLogOut, LuSettings, LuUser } from "react-icons/lu";
import type { IconType } from "react-icons";
import { createDemoApi, createSupabaseApi, type AdminApi } from "./api";
import { CERTIFICATES, CollectionTab, PHOTOS, PROJECTS, SKILLS } from "./Collections";
import { btnGhost, btnPrimary, inputCls } from "./fields";
import { ProfileTab, SettingsTab } from "./Panels";

type Phase = "loading" | "login" | "recovery" | "denied" | "ready";
type TabId = "projects" | "certificates" | "skills" | "photos" | "profile" | "settings";

const TABS: Array<{ id: TabId; label: string; Icon: IconType }> = [
  { id: "projects", label: "Proyek", Icon: LuArchive },
  { id: "certificates", label: "Sertifikat", Icon: LuAward },
  { id: "skills", label: "Keahlian", Icon: LuLayers },
  { id: "photos", label: "Album", Icon: LuImages },
  { id: "profile", label: "Profil", Icon: LuUser },
  { id: "settings", label: "Pengaturan", Icon: LuSettings },
];

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[radial-gradient(ellipse_at_50%_30%,#141b2a_0%,#06080d_70%)] p-4">
      <div className="w-full max-w-md rounded-3xl border border-line bg-ink-2/90 p-8 shadow-2xl backdrop-blur">
        <p className="eyebrow">Admin</p>
        {children}
      </div>
    </div>
  );
}

function Setup() {
  return (
    <Shell>
      <h1 className="mt-2 font-serif text-3xl">Supabase belum terhubung</h1>
      <p className="mt-3 text-sm leading-relaxed text-cream/65">
        Isi <code className="text-gold">VITE_SUPABASE_URL</code> dan <code className="text-gold">VITE_SUPABASE_ANON_KEY</code> di file <code>.env</code> (lokal) dan di Vercel → Settings → Environment Variables,
        lalu deploy ulang. Panduan lengkap ada di <code>PANDUAN.md</code>.
      </p>
      {import.meta.env.DEV && (
        <a href="?demo=1" className={`${btnPrimary} mt-6`}>
          Coba mode demo
        </a>
      )}
    </Shell>
  );
}

function Login({ api }: { api: AdminApi }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "login") {
        await api.signIn(email, password);
      } else {
        await api.sendReset(email);
        toast.success("Link reset password terkirim. Cek email Anda.");
        setMode("login");
      }
    } catch (err) {
      const msg = (err as Error).message;
      toast.error(/invalid login/i.test(msg) ? "Email atau password salah." : msg);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Shell>
      <h1 className="mt-2 font-serif text-3xl">{mode === "login" ? "Masuk" : "Lupa password"}</h1>
      <p className="mt-2 text-sm text-cream/55">{mode === "login" ? "Kelola isi portofolio tanpa coding." : "Masukkan email admin; kami kirim link untuk membuat password baru."}</p>
      {api.mode === "demo" && <p className="mt-4 rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-xs text-gold">Mode demo: isi email/password apa saja. Tidak ada yang tersimpan.</p>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-cream/75">
            Email
          </label>
          <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </div>
        {mode === "login" && (
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-cream/75">
              Password
            </label>
            <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
          </div>
        )}
        <button type="submit" className={`${btnPrimary} w-full`} disabled={busy}>
          {busy ? "Memproses…" : mode === "login" ? "Masuk" : "Kirim link reset"}
        </button>
      </form>
      <button type="button" onClick={() => setMode(mode === "login" ? "reset" : "login")} className="mt-4 text-sm text-cream/55 hover:text-gold">
        {mode === "login" ? "Lupa password?" : "← Kembali ke login"}
      </button>
    </Shell>
  );
}

function Recovery({ api, onDone }: { api: AdminApi; onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return toast.error("Password minimal 8 karakter.");
    if (pw !== pw2) return toast.error("Konfirmasi password tidak sama.");
    setBusy(true);
    try {
      await api.updatePassword(pw);
      toast.success("Password baru tersimpan.");
      onDone();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Shell>
      <h1 className="mt-2 font-serif text-3xl">Buat password baru</h1>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input type="password" autoComplete="new-password" placeholder="Password baru (min. 8 karakter)" value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} />
        <input type="password" autoComplete="new-password" placeholder="Ulangi password" value={pw2} onChange={(e) => setPw2(e.target.value)} className={inputCls} />
        <button type="submit" className={`${btnPrimary} w-full`} disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan password"}
        </button>
      </form>
    </Shell>
  );
}

export default function AdminApp() {
  const api = useMemo<AdminApi | null>(() => {
    const demo = import.meta.env.DEV && new URLSearchParams(window.location.search).has("demo");
    return demo ? createDemoApi() : createSupabaseApi();
  }, []);
  const [phase, setPhase] = useState<Phase>("loading");
  const [email, setEmail] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>(() => {
    const h = window.location.hash.slice(1) as TabId;
    return TABS.some((t) => t.id === h) ? h : "projects";
  });

  const phaseRef = useRef<Phase>("loading");
  phaseRef.current = phase;
  const aliveRef = useRef(true);

  const check = useCallback(
    async (mail: string | null) => {
      if (!api) return;
      if (!mail) {
        if (aliveRef.current) setPhase("login");
        return;
      }
      setEmail(mail);
      try {
        const ok = await api.isAdmin();
        if (aliveRef.current) setPhase(ok ? "ready" : "denied");
      } catch {
        if (aliveRef.current) setPhase("denied");
      }
    },
    [api],
  );

  useEffect(() => {
    if (!api) return;
    aliveRef.current = true;
    // Supabase warns against awaiting its own calls inside the auth callback → defer with setTimeout.
    const off = api.onAuthChange((event, mail) => {
      window.setTimeout(() => {
        if (!aliveRef.current) return;
        if (event === "recovery") setPhase("recovery");
        else if (event === "signed-out") {
          setEmail(null);
          setPhase("login");
        } else if (phaseRef.current !== "recovery") check(mail);
      }, 0);
    });
    api.currentEmail().then((mail) => {
      if (aliveRef.current && phaseRef.current === "loading") check(mail);
    });
    return () => {
      aliveRef.current = false;
      off();
    };
  }, [api, check]);

  useEffect(() => {
    window.history.replaceState(null, "", `#${tab}`);
  }, [tab]);

  const toaster = <Toaster position="bottom-center" toastOptions={{ className: "app-toast", duration: 3500 }} />;
  if (!api) return <Setup />;
  if (phase === "loading")
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold/30 border-t-gold" aria-label="Memuat" />
      </div>
    );
  if (phase === "login")
    return (
      <>
        <Login api={api} />
        {toaster}
      </>
    );
  if (phase === "recovery")
    return (
      <>
        <Recovery
          api={api}
          onDone={() => {
            setPhase("loading");
            api.currentEmail().then(check);
          }}
        />
        {toaster}
      </>
    );
  if (phase === "denied")
    return (
      <Shell>
        <h1 className="mt-2 font-serif text-3xl">Akses ditolak</h1>
        <p className="mt-3 text-sm leading-relaxed text-cream/65">
          Akun <strong className="text-cream">{email}</strong> belum terdaftar sebagai admin. Tambahkan email ini ke tabel <code className="text-gold">admins</code> di Supabase (Table Editor), lalu masuk lagi.
        </p>
        <button type="button" className={`${btnGhost} mt-6`} onClick={() => api.signOut()}>
          <LuLogOut aria-hidden className="h-4 w-4" />
          Keluar
        </button>
      </Shell>
    );

  return (
    <div className="min-h-dvh">
      {api.mode === "demo" && <div className="bg-gold px-4 py-1.5 text-center text-xs font-semibold text-ink">Mode demo — perubahan tidak disimpan ke database.</div>}
      <header className="sticky top-0 z-30 border-b border-line bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-6">
          <a href="/" className="flex items-center gap-3" target="_blank" rel="noopener">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/40 font-serif text-lg text-gold">A</span>
            <span className="hidden leading-tight sm:block">
              <span className="block font-serif text-lg">Admin portofolio</span>
              <span className="block text-xs text-cream/50">{email}</span>
            </span>
          </a>
          <div className="flex items-center gap-2">
            <a href="/" target="_blank" rel="noopener" className={btnGhost}>
              <LuExternalLink aria-hidden className="h-4 w-4" />
              <span className="hidden sm:inline">Lihat situs</span>
            </a>
            <button type="button" className={btnGhost} onClick={() => api.signOut()}>
              <LuLogOut aria-hidden className="h-4 w-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
        <nav aria-label="Menu admin" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2 md:px-5 [scrollbar-width:none]">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={tab === id ? "page" : undefined}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm transition ${tab === id ? "bg-cream text-ink" : "text-cream/65 hover:bg-cream/10 hover:text-cream"}`}
            >
              <Icon aria-hidden className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10">
        {tab === "projects" && <CollectionTab key="projects" api={api} config={PROJECTS} />}
        {tab === "certificates" && <CollectionTab key="certificates" api={api} config={CERTIFICATES} />}
        {tab === "skills" && <CollectionTab key="skills" api={api} config={SKILLS} />}
        {tab === "photos" && <CollectionTab key="photos" api={api} config={PHOTOS} />}
        {tab === "profile" && <ProfileTab api={api} />}
        {tab === "settings" && <SettingsTab api={api} />}
      </main>
      {toaster}
    </div>
  );
}
