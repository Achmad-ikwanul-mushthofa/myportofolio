/** Profile editor and site settings (Vercel deploy hook → "Perbarui SEO"). */
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import toast from "react-hot-toast";
import { LuExternalLink, LuRefreshCw, LuSave } from "react-icons/lu";
import type { DbProfileRow } from "../content/db";
import type { AdminApi } from "./api";
import { Bilingual, ListInput, TextInput, Toggle, UploadField, btnGhost, btnPrimary, inputCls } from "./fields";

function Card({ title, children, intro }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-5 rounded-3xl border border-line bg-ink-2 p-6">
      <legend className="sr-only">{title}</legend>
      <div>
        <h2 className="font-serif text-2xl">{title}</h2>
        {intro && <p className="mt-1 text-sm text-cream/50">{intro}</p>}
      </div>
      {children}
    </fieldset>
  );
}

export function ProfileTab({ api }: { api: AdminApi }) {
  const [p, setP] = useState<DbProfileRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    api
      .getProfile()
      .then((row) => setP(row))
      .catch((e) => toast.error(`Gagal memuat profil: ${(e as Error).message}`));
  }, [api]);

  if (!p) return <div className="h-96 animate-pulse rounded-3xl bg-cream/[0.04]" />;

  const set = <K extends keyof DbProfileRow>(k: K, v: DbProfileRow[K]) => setP((cur) => (cur ? { ...cur, [k]: v } : cur));
  const bi = (key: "role" | "headline" | "summary" | "bio" | "education") => (lang: "en" | "id", v: string) => set(`${key}_${lang}` as keyof DbProfileRow, v as never);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!p.name.trim()) return toast.error("Nama wajib diisi.");
    setSaving(true);
    try {
      const { updated_at: _u, ...row } = p;
      void _u;
      setP(await api.saveProfile(row));
      setVersion((v) => v + 1);
      toast.success("Profil tersimpan — langsung tampil di situs.");
    } catch (err) {
      toast.error(`Gagal menyimpan: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6" key={version}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Profil</h1>
          <p className="mt-1.5 max-w-xl text-sm text-cream/55">Tampil di monitor (AchmadOS), versi teks, dan data SEO (nama, jabatan, deskripsi Google).</p>
        </div>
        <button type="submit" className={btnPrimary} disabled={saving}>
          <LuSave aria-hidden className="h-4 w-4" />
          {saving ? "Menyimpan…" : "Simpan profil"}
        </button>
      </div>

      <Card title="Identitas">
        <TextInput label="Nama lengkap" value={p.name} onChange={(v) => set("name", v)} required />
        <ListInput
          label="Variasi ejaan nama (SEO)"
          value={p.alternate_names ?? []}
          onChange={(v) => set("alternate_names", v)}
          help="Ejaan lain yang mungkin diketik orang di Google, pisahkan dengan koma. Contoh: Achmad Ikhwanul, Ahmad Ikwanul."
        />
        <Bilingual label="Jabatan" en={p.role_en} id={p.role_id} onChange={bi("role")} required />
        <Bilingual label="Headline" en={p.headline_en} id={p.headline_id} onChange={bi("headline")} />
        <Bilingual label="Ringkasan (deskripsi Google)" en={p.summary_en} id={p.summary_id} onChange={bi("summary")} multiline rows={3} />
        <Bilingual label="Tentang saya" en={p.bio_en} id={p.bio_id} onChange={bi("bio")} multiline rows={5} />
        <Bilingual label="Pendidikan" en={p.education_en} id={p.education_id} onChange={bi("education")} />
        <div className="grid gap-3 md:grid-cols-2">
          <ListInput label="Poin keahlian · English" value={p.highlights_en ?? []} onChange={(v) => set("highlights_en", v)} lines />
          <ListInput label="Poin keahlian · Indonesia" value={p.highlights_id ?? []} onChange={(v) => set("highlights_id", v)} lines />
        </div>
        <Toggle label="Terbuka untuk peluang kerja" checked={p.available} onChange={(v) => set("available", v)} help="Menampilkan lencana hijau “Open to opportunities”." />
      </Card>

      <Card title="Kontak & sosial media">
        <div className="grid gap-4 md:grid-cols-2">
          <TextInput label="Lokasi" value={p.location} onChange={(v) => set("location", v)} placeholder="Jakarta, Indonesia" />
          <TextInput label="Email" type="email" value={p.email} onChange={(v) => set("email", v)} />
          <TextInput label="WhatsApp" value={p.whatsapp} onChange={(v) => set("whatsapp", v.replace(/[^\d]/g, ""))} placeholder="6281234567890" help="Format internasional tanpa + atau spasi. Form kontak mengirim pesan ke nomor ini." />
          <TextInput label="GitHub" value={p.github} onChange={(v) => set("github", v)} placeholder="https://github.com/…" />
          <TextInput label="LinkedIn" value={p.linkedin} onChange={(v) => set("linkedin", v)} placeholder="https://www.linkedin.com/in/…" />
          <TextInput label="Instagram" value={p.instagram} onChange={(v) => set("instagram", v)} placeholder="https://instagram.com/…" />
        </div>
      </Card>

      <Card title="Foto & CV">
        <UploadField api={api} label="Foto profil" value={p.photo_url} onChange={(v) => set("photo_url", v)} folder="profile" help="Tampil di bingkai foto di meja kerja, aplikasi Tentang di monitor, dan versi teks. Rasio 4:5 paling bagus." />
        <UploadField api={api} label="Foto alternatif" value={p.photo_alt_url} onChange={(v) => set("photo_alt_url", v)} folder="profile" help="Tampil di bagian Tentang pada versi teks. Bingkai emas di meja samping kasur memakai foto pertama di tab Album (foto ini hanya dipakai jika album kosong). Kosongkan jika tidak dipakai." />
        <UploadField api={api} label="CV (PDF)" value={p.cv_url} onChange={(v) => set("cv_url", v)} folder="cv" kind="file" help="Tombol “Unduh CV” mengarah ke file ini." />
      </Card>
    </form>
  );
}

const HOOK_KEY = "vercel_deploy_hook";

export function SettingsTab({ api }: { api: AdminApi }) {
  const [hook, setHook] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .getSetting(HOOK_KEY)
      .then((v) => setHook(v))
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, [api]);

  const save = async () => {
    const v = hook.trim();
    if (v && !/^https:\/\/api\.vercel\.com\//.test(v)) return toast.error("URL Deploy Hook Vercel diawali https://api.vercel.com/…");
    try {
      await api.setSetting(HOOK_KEY, v);
      toast.success("Pengaturan tersimpan.");
    } catch (e) {
      toast.error(`Gagal menyimpan: ${(e as Error).message}`);
    }
  };

  const rebuild = async () => {
    const v = hook.trim();
    if (!v) return toast.error("Isi dulu URL Deploy Hook di atas.");
    setBusy(true);
    try {
      await fetch(v, { method: "POST", mode: "no-cors" });
      toast.success("Build dimulai! Halaman SEO diperbarui dalam ±1–2 menit.");
    } catch (e) {
      toast.error(`Gagal memicu build: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl">Pengaturan</h1>
        <p className="mt-1.5 max-w-xl text-sm text-cream/55">Perbarui halaman SEO setelah mengubah konten.</p>
      </div>
      <Card
        title="Perbarui SEO"
        intro="Pengunjung langsung melihat konten terbaru. Tombol ini membangun ulang halaman statis agar Google juga membaca konten terbaru (judul, deskripsi, sitemap)."
      >
        <div>
          <label htmlFor="hook" className="mb-1.5 block text-xs font-semibold tracking-wide text-cream/75">
            URL Deploy Hook Vercel
          </label>
          <input id="hook" type="password" autoComplete="off" value={hook} onChange={(e) => setHook(e.target.value)} disabled={!loaded} placeholder="https://api.vercel.com/v1/integrations/deploy/…" className={inputCls} />
          <p className="mt-1.5 text-xs leading-relaxed text-cream/45">
            Buat di Vercel → Project → Settings → Git → Deploy Hooks (nama bebas, branch <code className="text-cream/70">main</code>). Hanya admin yang bisa melihat URL ini.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className={btnGhost} onClick={save} disabled={!loaded}>
            <LuSave aria-hidden className="h-4 w-4" />
            Simpan URL
          </button>
          <button type="button" className={btnPrimary} onClick={rebuild} disabled={busy || !hook.trim()}>
            <LuRefreshCw aria-hidden className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} />
            Perbarui SEO sekarang
          </button>
        </div>
      </Card>
      <Card title="Tautan berguna">
        <ul className="space-y-2 text-sm">
          {[
            ["Lihat situs", "/"],
            ["Google Search Console", "https://search.google.com/search-console"],
            ["Supabase Dashboard", "https://supabase.com/dashboard"],
            ["Vercel Dashboard", "https://vercel.com/dashboard"],
          ].map(([label, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noopener" className="inline-flex items-center gap-2 text-cream/75 hover:text-gold">
                <LuExternalLink aria-hidden className="h-4 w-4" />
                {label}
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
