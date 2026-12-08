/** Form controls for the admin panel (Indonesian UI). */
import { useId, useRef, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import { LuFileText, LuImagePlus, LuLoaderCircle, LuTrash2, LuUpload } from "react-icons/lu";
import { SKILL_ICON_KEYS, SkillIcon, getSkillIcon } from "../ui/icons";
import { compressImage, type AdminApi } from "./api";

export const inputCls =
  "w-full rounded-xl border border-line bg-ink/70 px-3.5 py-2.5 text-sm text-cream placeholder:text-cream/30 transition focus:border-gold/60 focus:outline-none";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-[#f2c98a] disabled:cursor-not-allowed disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-cream/85 transition hover:border-gold/50 hover:text-gold disabled:opacity-50";
export const btnIcon =
  "inline-flex h-9 w-9 items-center justify-center rounded-full border border-line text-cream/70 transition hover:border-gold/50 hover:text-gold disabled:pointer-events-none disabled:opacity-30";

export function Field({ label, help, htmlFor, children, required }: { label: string; help?: ReactNode; htmlFor?: string; children: ReactNode; required?: boolean }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold tracking-wide text-cream/75">
        {label}
        {required && <span className="ml-0.5 text-gold">*</span>}
      </label>
      {children}
      {help && <p className="mt-1.5 text-xs leading-relaxed text-cream/45">{help}</p>}
    </div>
  );
}

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  help,
  required,
  multiline,
  rows = 4,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  help?: ReactNode;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  type?: string;
}) {
  const id = useId();
  return (
    <Field label={label} help={help} htmlFor={id} required={required}>
      {multiline ? (
        <textarea id={id} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputCls} resize-y`} />
      ) : (
        <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={inputCls} />
      )}
    </Field>
  );
}

/** English + Indonesian versions of one text. Indonesian may stay empty (the site then shows English). */
export function Bilingual({
  label,
  en,
  id,
  onChange,
  multiline,
  required,
  rows,
  placeholder,
}: {
  label: string;
  en: string;
  id: string;
  onChange: (lang: "en" | "id", v: string) => void;
  multiline?: boolean;
  required?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <TextInput label={`${label} · English`} value={en} onChange={(v) => onChange("en", v)} multiline={multiline} rows={rows} required={required} placeholder={placeholder} />
      <TextInput label={`${label} · Indonesia`} value={id} onChange={(v) => onChange("id", v)} multiline={multiline} rows={rows} placeholder="Opsional — kosong = pakai versi English" />
    </div>
  );
}

/** A list of short texts. `lines`: one item per line (textarea); otherwise comma-separated. */
export function ListInput({ label, value, onChange, help, lines, placeholder }: { label: string; value: string[]; onChange: (v: string[]) => void; help?: ReactNode; lines?: boolean; placeholder?: string }) {
  const id = useId();
  const [text, setText] = useState(() => value.join(lines ? "\n" : ", "));
  const commit = (t: string) => {
    setText(t);
    onChange(
      t
        .split(lines ? /\n/ : /,/)
        .map((s) => s.trim())
        .filter(Boolean),
    );
  };
  return (
    <Field label={label} help={help ?? (lines ? "Satu item per baris." : "Pisahkan dengan koma.")} htmlFor={id}>
      {lines ? (
        <textarea id={id} rows={4} value={text} onChange={(e) => commit(e.target.value)} placeholder={placeholder} className={`${inputCls} resize-y`} />
      ) : (
        <input id={id} value={text} onChange={(e) => commit(e.target.value)} placeholder={placeholder} className={inputCls} />
      )}
    </Field>
  );
}

export function Toggle({ label, checked, onChange, help }: { label: string; checked: boolean; onChange: (v: boolean) => void; help?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full border border-line bg-ink transition peer-checked:border-gold/60 peer-checked:bg-gold/30 peer-focus-visible:outline-2 peer-focus-visible:outline-gold" />
        <span className="absolute top-1 left-1 h-4 w-4 rounded-full bg-cream/60 transition peer-checked:translate-x-5 peer-checked:bg-gold" />
      </span>
      <span>
        <span className="block text-sm text-cream">{label}</span>
        {help && <span className="mt-0.5 block text-xs text-cream/45">{help}</span>}
      </span>
    </label>
  );
}

export function SelectInput({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Array<{ value: string; label: string }> }) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-ink-2">
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function IconPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <Field label="Ikon" htmlFor={id} help="Ikon yang tampil di daftar keahlian.">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-ink">
          <SkillIcon icon={value} className="h-5 w-5" />
        </span>
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
          {SKILL_ICON_KEYS.map((k) => (
            <option key={k} value={k} className="bg-ink-2">
              {getSkillIcon(k).label}
            </option>
          ))}
        </select>
      </div>
    </Field>
  );
}

/** Image (compressed to WebP in the browser) or file (e.g. a PDF CV) upload to Supabase Storage, or a pasted URL. */
export function UploadField({
  api,
  label,
  value,
  onChange,
  folder,
  kind = "image",
  help,
}: {
  api: AdminApi;
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: string;
  kind?: "image" | "file";
  help?: ReactNode;
}) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error("File terlalu besar (maks. 15 MB).");
      return;
    }
    setBusy(true);
    try {
      let url: string;
      if (kind === "image") {
        const { blob, ext } = await compressImage(file);
        url = await api.upload(folder, blob, ext);
      } else {
        const ext = (file.name.split(".").pop() || "bin").toLowerCase();
        url = await api.upload(folder, file, ext);
      }
      onChange(url);
      toast.success("File terunggah. Jangan lupa klik Simpan.");
    } catch (e) {
      toast.error(`Gagal mengunggah: ${(e as Error).message}`);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  return (
    <Field label={label} htmlFor={id} help={help}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        {kind === "image" ? (
          <div className="flex h-28 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-ink sm:w-44">
            {value ? <img src={value} alt="" className="h-full w-full object-contain" /> : <LuImagePlus aria-hidden className="h-7 w-7 text-cream/25" />}
          </div>
        ) : (
          value && (
            <a href={value} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-xl border border-line bg-ink px-3 py-2.5 text-sm text-cream/80 hover:text-gold">
              <LuFileText aria-hidden className="h-4 w-4" />
              Lihat file
            </a>
          )
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnGhost} onClick={() => fileRef.current?.click()} disabled={busy}>
              {busy ? <LuLoaderCircle aria-hidden className="h-4 w-4 animate-spin" /> : <LuUpload aria-hidden className="h-4 w-4" />}
              {busy ? "Mengunggah…" : value ? "Ganti file" : "Unggah file"}
            </button>
            {value && (
              <button type="button" className={btnGhost} onClick={() => onChange("")} disabled={busy}>
                <LuTrash2 aria-hidden className="h-4 w-4" />
                Kosongkan
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={kind === "image" ? "image/png,image/jpeg,image/webp,image/avif" : "application/pdf"}
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="…atau tempel URL" className={`${inputCls} text-xs`} />
        </div>
      </div>
    </Field>
  );
}
