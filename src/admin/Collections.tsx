/** Generic list + editor for projects, certificates, skills and album photos. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { LuArrowDown, LuArrowUp, LuEye, LuEyeOff, LuPencil, LuPlus, LuStar, LuTrash2, LuX } from "react-icons/lu";
import { slugify } from "../content/db";
import { SKILL_CATEGORIES } from "../content/types";
import { SkillIcon } from "../ui/icons";
import type { AdminApi, RowOf, Table } from "./api";
import { Bilingual, IconPicker, ListInput, SelectInput, TextInput, Toggle, UploadField, btnGhost, btnIcon, btnPrimary } from "./fields";

type Draft = Record<string, unknown>;

type FieldDef =
  | { kind: "bilingual"; key: string; label: string; required?: boolean; multiline?: boolean; rows?: number }
  | { kind: "text"; key: string; label: string; required?: boolean; placeholder?: string; help?: string; type?: string }
  | { kind: "list"; key: string; label: string; placeholder?: string; help?: string }
  | { kind: "image"; key: string; label: string; folder: string; help?: string; required?: boolean }
  | { kind: "select"; key: string; label: string; options: Array<{ value: string; label: string }> }
  | { kind: "icon"; key: string }
  | { kind: "toggle"; key: string; label: string; help?: string }
  | { kind: "row"; fields: FieldDef[] };

interface CollectionConfig<T extends Table> {
  table: T;
  title: string;
  singular: string;
  intro: string;
  fields: FieldDef[];
  blank: () => Draft;
  display: (r: RowOf<T>) => { title: string; subtitle: string; image?: string; icon?: string; featured?: boolean };
  /** Field used to build the URL slug, if the table has one. */
  slugFrom?: string;
}

const CATEGORY_LABEL: Record<string, string> = { frontend: "Frontend", backend: "Backend", database: "Database", mobile: "Mobile", tools: "Tools" };

export const PROJECTS: CollectionConfig<"projects"> = {
  table: "projects",
  title: "Proyek",
  singular: "proyek",
  intro: "Proyek tampil sebagai kotak di dalam lemari (urutan teratas = rak setinggi mata) dan di versi teks.",
  slugFrom: "title_en",
  fields: [
    { kind: "bilingual", key: "title", label: "Judul", required: true },
    { kind: "bilingual", key: "category", label: "Kategori" },
    { kind: "bilingual", key: "description", label: "Deskripsi", multiline: true, rows: 5, required: true },
    { kind: "image", key: "image_url", label: "Screenshot", folder: "projects", help: "Otomatis dikompres ke WebP (maks. 1600 px). Rasio 16:10 terlihat paling bagus." },
    { kind: "list", key: "tech", label: "Teknologi", placeholder: "React, TypeScript, Tailwind CSS" },
    {
      kind: "row",
      fields: [
        { kind: "text", key: "live_url", label: "Link demo", placeholder: "https://…", type: "url" },
        { kind: "text", key: "github_url", label: "Link source code", placeholder: "https://github.com/…", type: "url" },
      ],
    },
    {
      kind: "row",
      fields: [
        { kind: "text", key: "year", label: "Tahun", placeholder: "2026" },
        { kind: "text", key: "slug", label: "Slug (URL)", help: "Kosongkan untuk dibuat otomatis." },
      ],
    },
    { kind: "toggle", key: "featured", label: "Proyek unggulan" },
    { kind: "toggle", key: "published", label: "Tayang di situs", help: "Matikan untuk menyimpan sebagai draft." },
  ],
  blank: () => ({ title_en: "", title_id: "", category_en: "", category_id: "", description_en: "", description_id: "", image_url: "", tech: [], live_url: "", github_url: "", year: String(new Date().getFullYear()), slug: "", featured: false, published: true }),
  display: (r) => ({ title: r.title_id || r.title_en, subtitle: [r.category_id || r.category_en, r.year].filter(Boolean).join(" · "), image: r.image_url, featured: r.featured }),
};

export const CERTIFICATES: CollectionConfig<"certificates"> = {
  table: "certificates",
  title: "Sertifikat",
  singular: "sertifikat",
  intro: "Sertifikat tampil sebagai bingkai di album dinding (maks. 9 bingkai; sisanya ada di album) dan di versi teks.",
  slugFrom: "title_en",
  fields: [
    { kind: "bilingual", key: "title", label: "Nama sertifikat", required: true },
    {
      kind: "row",
      fields: [
        { kind: "text", key: "issuer", label: "Penerbit", required: true, placeholder: "Dicoding" },
        { kind: "text", key: "year", label: "Tahun", placeholder: "2026" },
      ],
    },
    { kind: "image", key: "image_url", label: "Gambar sertifikat", folder: "certificates", help: "Foto/scan sertifikat. Otomatis dikompres ke WebP." },
    {
      kind: "row",
      fields: [
        { kind: "text", key: "credential_url", label: "Link verifikasi", placeholder: "https://…", type: "url" },
        { kind: "text", key: "credential_id", label: "ID kredensial", placeholder: "Opsional" },
      ],
    },
    { kind: "text", key: "slug", label: "Slug (URL)", help: "Kosongkan untuk dibuat otomatis." },
    { kind: "toggle", key: "published", label: "Tayang di situs", help: "Matikan untuk menyimpan sebagai draft." },
  ],
  blank: () => ({ title_en: "", title_id: "", issuer: "", year: String(new Date().getFullYear()), image_url: "", credential_url: "", credential_id: "", slug: "", published: true }),
  display: (r) => ({ title: r.title_id || r.title_en, subtitle: [r.issuer, r.year].filter(Boolean).join(" · "), image: r.image_url }),
};

export const SKILLS: CollectionConfig<"skills"> = {
  table: "skills",
  title: "Keahlian",
  singular: "keahlian",
  intro: "Keahlian tampil sebagai buku di rak dinding (maks. 14 buku) dan sebagai daftar di panel Keahlian.",
  fields: [
    { kind: "text", key: "name", label: "Nama", required: true, placeholder: "React JS" },
    {
      kind: "row",
      fields: [
        { kind: "select", key: "category", label: "Kategori", options: SKILL_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] })) },
        { kind: "icon", key: "icon" },
      ],
    },
    { kind: "toggle", key: "published", label: "Tayang di situs" },
  ],
  blank: () => ({ name: "", icon: "code", category: "frontend", published: true }),
  display: (r) => ({ title: r.name, subtitle: CATEGORY_LABEL[r.category] ?? r.category, icon: r.icon }),
};

export const PHOTOS: CollectionConfig<"photos"> = {
  table: "photos",
  title: "Album foto",
  singular: "foto",
  intro: "Foto-foto ini terbuka saat pengunjung mengklik bingkai emas di meja samping kasur. Foto paling atas menjadi sampul bingkai; atur urutannya dengan tombol panah.",
  fields: [
    { kind: "image", key: "image_url", label: "Foto", folder: "album", required: true, help: "Otomatis dikompres ke WebP. Foto tegak maupun mendatar sama-sama bisa." },
    { kind: "bilingual", key: "caption", label: "Keterangan (opsional)" },
    { kind: "toggle", key: "published", label: "Tayang di situs", help: "Matikan untuk menyembunyikan foto tanpa menghapusnya." },
  ],
  blank: () => ({ image_url: "", caption_en: "", caption_id: "", published: true }),
  display: (r) => ({ title: r.caption_id || r.caption_en || "Tanpa keterangan", subtitle: r.caption_id && r.caption_en && r.caption_en !== r.caption_id ? r.caption_en : "", image: r.image_url }),
};

function FieldView({ def, draft, set, api }: { def: FieldDef; draft: Draft; set: (k: string, v: unknown) => void; api: AdminApi }) {
  const str = (k: string) => (typeof draft[k] === "string" ? (draft[k] as string) : "");
  switch (def.kind) {
    case "bilingual":
      return (
        <Bilingual
          label={def.label}
          en={str(`${def.key}_en`)}
          id={str(`${def.key}_id`)}
          onChange={(lang, v) => set(`${def.key}_${lang}`, v)}
          multiline={def.multiline}
          rows={def.rows}
          required={def.required}
        />
      );
    case "text":
      return <TextInput label={def.label} value={str(def.key)} onChange={(v) => set(def.key, v)} required={def.required} placeholder={def.placeholder} help={def.help} type={def.type} />;
    case "list":
      return <ListInput label={def.label} value={(draft[def.key] as string[]) ?? []} onChange={(v) => set(def.key, v)} placeholder={def.placeholder} help={def.help} />;
    case "image":
      return <UploadField api={api} label={def.label} value={str(def.key)} onChange={(v) => set(def.key, v)} folder={def.folder} help={def.help} />;
    case "select":
      return <SelectInput label={def.label} value={str(def.key)} onChange={(v) => set(def.key, v)} options={def.options} />;
    case "icon":
      return <IconPicker value={str(def.key) || "code"} onChange={(v) => set(def.key, v)} />;
    case "toggle":
      return <Toggle label={def.label} checked={Boolean(draft[def.key])} onChange={(v) => set(def.key, v)} help={def.help} />;
    case "row":
      return (
        <div className="grid gap-4 md:grid-cols-2">
          {def.fields.map((f, i) => (
            <FieldView key={i} def={f} draft={draft} set={set} api={api} />
          ))}
        </div>
      );
  }
}

function requiredKeys(fields: FieldDef[]): Array<{ key: string; label: string }> {
  return fields.flatMap((f) => {
    if (f.kind === "row") return requiredKeys(f.fields);
    if (f.kind === "bilingual" && f.required) return [{ key: `${f.key}_en`, label: `${f.label} (English)` }];
    if ((f.kind === "text" || f.kind === "image") && f.required) return [{ key: f.key, label: f.label }];
    return [];
  });
}

function Editor<T extends Table>({ config, api, initial, onClose, onSaved, existingSlugs }: { config: CollectionConfig<T>; api: AdminApi; initial: Draft; onClose: () => void; onSaved: () => void; existingSlugs: string[] }) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [saving, setSaving] = useState(false);
  const isNew = !initial.id;
  const set = (k: string, v: unknown) => setDraft((d) => ({ ...d, [k]: v }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const missing = requiredKeys(config.fields).filter((r) => !String(draft[r.key] ?? "").trim());
    if (missing.length) {
      toast.error(`Lengkapi dulu: ${missing.map((m) => m.label).join(", ")}`);
      return;
    }
    const row: Draft = { ...draft };
    delete row.created_at;
    delete row.updated_at;
    if (config.slugFrom) {
      let slug = slugify(String(row.slug || row[config.slugFrom] || "item")) || "item";
      const taken = new Set(existingSlugs.filter((s) => s !== initial.slug));
      const base = slug;
      for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
      row.slug = slug;
    }
    setSaving(true);
    try {
      if (isNew) {
        delete row.id;
        await api.insert(config.table, row as Partial<RowOf<T>>);
      } else {
        const id = String(row.id);
        delete row.id;
        await api.update(config.table, id, row as Partial<RowOf<T>>);
      }
      toast.success("Tersimpan — perubahan langsung tampil di situs.");
      onSaved();
    } catch (err) {
      toast.error(`Gagal menyimpan: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-3xl flex-col border-l border-line bg-ink-2 shadow-2xl"
        aria-label={`${isNew ? "Tambah" : "Ubah"} ${config.singular}`}
      >
        <header className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-serif text-2xl">
            {isNew ? "Tambah" : "Ubah"} {config.singular}
          </h2>
          <button type="button" className={btnIcon} onClick={onClose} aria-label="Tutup">
            <LuX aria-hidden className="h-4 w-4" />
          </button>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
          {config.fields.map((f, i) => (
            <FieldView key={i} def={f} draft={draft} set={set} api={api} />
          ))}
        </div>
        <footer className="flex items-center justify-end gap-3 border-t border-line px-6 py-4">
          <button type="button" className={btnGhost} onClick={onClose}>
            Batal
          </button>
          <button type="submit" className={btnPrimary} disabled={saving}>
            {saving ? "Menyimpan…" : "Simpan"}
          </button>
        </footer>
      </form>
    </div>
  );
}

export function CollectionTab<T extends Table>({ api, config }: { api: AdminApi; config: CollectionConfig<T> }) {
  const [rows, setRows] = useState<RowOf<T>[] | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setRows(await api.list(config.table));
    } catch (e) {
      toast.error(`Gagal memuat ${config.title.toLowerCase()}: ${(e as Error).message}`);
      setRows([]);
    }
  }, [api, config]);

  useEffect(() => {
    setRows(null);
    load();
  }, [load]);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) toast.success(ok);
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const move = (index: number, dir: -1 | 1) => {
    if (!rows) return;
    const order = [...rows];
    const [item] = order.splice(index, 1);
    order.splice(index + dir, 0, item);
    run(async () => {
      for (let i = 0; i < order.length; i++) {
        if (order[i].sort_order !== i) await api.update(config.table, order[i].id, { sort_order: i } as Partial<RowOf<T>>);
      }
    });
  };

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">{config.title}</h1>
          <p className="mt-1.5 max-w-xl text-sm text-cream/55">{config.intro}</p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setEditing({ ...config.blank(), sort_order: rows?.length ?? 0 })}>
          <LuPlus aria-hidden className="h-4 w-4" />
          Tambah {config.singular}
        </button>
      </div>

      {!rows ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-cream/[0.04]" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-cream/55">Belum ada {config.singular}. Klik “Tambah {config.singular}”.</div>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r, i) => {
            const d = config.display(r);
            return (
              <li key={r.id} className={`flex items-center gap-4 rounded-2xl border border-line bg-ink-2 p-3 pr-4 transition ${r.published ? "" : "opacity-60"}`}>
                <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-ink">
                  {d.image ? <img src={d.image} alt="" className="h-full w-full object-cover" loading="lazy" /> : d.icon ? <SkillIcon icon={d.icon} className="h-6 w-6" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate font-medium">
                    {d.title || "(tanpa judul)"}
                    {d.featured && <LuStar aria-label="Unggulan" className="h-3.5 w-3.5 shrink-0 fill-gold text-gold" />}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-cream/50">
                    {d.subtitle}
                    {!r.published && <span className="ml-2 rounded-full bg-cream/10 px-2 py-0.5 text-[10px] tracking-wide text-cream/70 uppercase">Draft</span>}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button type="button" className={btnIcon} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Naikkan" title="Naikkan">
                    <LuArrowUp aria-hidden className="h-4 w-4" />
                  </button>
                  <button type="button" className={btnIcon} disabled={busy || i === rows.length - 1} onClick={() => move(i, 1)} aria-label="Turunkan" title="Turunkan">
                    <LuArrowDown aria-hidden className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={btnIcon}
                    disabled={busy}
                    onClick={() => run(() => api.update(config.table, r.id, { published: !r.published } as Partial<RowOf<T>>), r.published ? "Disembunyikan dari situs" : "Ditayangkan")}
                    aria-label={r.published ? "Sembunyikan" : "Tayangkan"}
                    title={r.published ? "Sembunyikan" : "Tayangkan"}
                  >
                    {r.published ? <LuEye aria-hidden className="h-4 w-4" /> : <LuEyeOff aria-hidden className="h-4 w-4" />}
                  </button>
                  <button type="button" className={btnIcon} onClick={() => setEditing({ ...(r as unknown as Draft) })} aria-label="Ubah" title="Ubah">
                    <LuPencil aria-hidden className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={`${btnIcon} hover:border-red-400/60 hover:text-red-300`}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`Hapus “${d.title}”? Tindakan ini tidak bisa dibatalkan.`)) run(() => api.remove(config.table, r.id), "Terhapus");
                    }}
                    aria-label="Hapus"
                    title="Hapus"
                  >
                    <LuTrash2 aria-hidden className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <Editor
          config={config}
          api={api}
          initial={editing}
          existingSlugs={(rows ?? []).map((r) => String((r as unknown as Draft).slug ?? ""))}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </section>
  );
}
