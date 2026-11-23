"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ImagePlus, Pencil, Plus, Smartphone, Trash2, Upload, X } from "lucide-react";
import {
  ApiError,
  formatNumber,
  formatRupiah,
  inputClass,
  request,
  slugify,
  type Gadget,
} from "./shared";
import {
  Alert,
  Card,
  CardHeader,
  EmptyState,
  Field,
  SearchInput,
  Segmented,
  Skeleton,
  Switch,
  buttonClass,
  cx,
  iconButtonClass,
  tableClass,
  tdClass,
  thClass,
  theadClass,
  trClass,
} from "./ui";

const MAX_IMAGE_MB = 10;

// Upload gambar ke server. Server yang mengubahnya jadi WebP.
async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);

  const response = await fetch("/api/admin/gadgets/upload", {
    method: "POST",
    body,
  });

  const text = await response.text();

  let data: { url?: string; error?: string } = {};
  try {
    data = JSON.parse(text);
  } catch {
    /* balasan bukan JSON */
  }

  if (!response.ok) {
    throw new ApiError(
      data.error ||
        `Gagal mengunggah gambar (status ${response.status}): ${
          text.slice(0, 200) || "balasan kosong"
        }`,
      response.status
    );
  }

  if (!data.url) {
    throw new ApiError("Server tidak mengembalikan alamat gambar.", 500);
  }

  return data.url;
}

function checkImage(file: File): string | null {
  if (!file.type.startsWith("image/")) return "File harus berupa gambar.";
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    return `Ukuran gambar maksimal ${MAX_IMAGE_MB} MB.`;
  }
  return null;
}

function Thumb({ src, alt, size = "md" }: { src?: string | null; alt: string; size?: "md" | "lg" }) {
  return (
    <div
      className={cx(
        "flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-adm-line bg-adm-subtle",
        size === "lg" ? "size-14" : "size-10"
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-contain p-0.5" />
      ) : (
        <Smartphone className="size-4 text-adm-fg-3" />
      )}
    </div>
  );
}

function ImageField({
  preview,
  current,
  disabled,
  onPick,
  compact = false,
}: {
  preview: string;
  current?: string | null;
  disabled: boolean;
  onPick: (file: File | null) => void;
  compact?: boolean;
}) {
  const shown = preview || current || "";

  return (
    <div className="flex items-center gap-3">
      <Thumb src={shown} alt="Pratinjau foto" size={compact ? "md" : "lg"} />
      <div className="min-w-0">
        <label
          className={cx(
            buttonClass("secondary", "sm"),
            "cursor-pointer",
            disabled && "pointer-events-none opacity-50"
          )}
        >
          {shown ? <Upload className="size-3.5" /> : <ImagePlus className="size-3.5" />}
          {shown ? "Ganti foto" : "Pilih foto"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            disabled={disabled}
            className="sr-only"
            onChange={(e) => {
              onPick(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
        </label>
        {!compact && (
          <p className="mt-1.5 text-xs text-adm-fg-3">PNG, JPG, atau WebP, maks {MAX_IMAGE_MB} MB. Otomatis diubah ke WebP.</p>
        )}
      </div>
    </div>
  );
}

type StatusFilter = "all" | "active" | "inactive";

/* --------------------------- Panel: Manajemen Gadget ---------------------- */

export function GadgetsPanel({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [gadgets, setGadgets] = useState<Gadget[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    brand: "",
    name: "",
    id: "",
    basePrice: "",
  });

  const [newFile, setNewFile] = useState<File | null>(null);
  const [newPreview, setNewPreview] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ brand: "", name: "", basePrice: "" });
  const [draftFile, setDraftFile] = useState<File | null>(null);
  const [draftPreview, setDraftPreview] = useState("");

  const fail = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    },
    [onUnauthorized]
  );

  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let cancelled = false;

    request<{ gadgets: Gadget[] }>("/api/admin/gadgets")
      .then((data) => {
        if (cancelled) return;
        setGadgets(data.gadgets);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) fail(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey, fail]);

  function pickNew(file: File | null) {
    if (newPreview) URL.revokeObjectURL(newPreview);

    if (file) {
      const problem = checkImage(file);
      if (problem) {
        setError(problem);
        setNewFile(null);
        setNewPreview("");
        return;
      }
    }

    setNewFile(file);
    setNewPreview(file ? URL.createObjectURL(file) : "");
  }

  function pickDraft(file: File | null) {
    if (draftPreview) URL.revokeObjectURL(draftPreview);

    if (file) {
      const problem = checkImage(file);
      if (problem) {
        setError(problem);
        setDraftFile(null);
        setDraftPreview("");
        return;
      }
    }

    setDraftFile(file);
    setDraftPreview(file ? URL.createObjectURL(file) : "");
  }

  function closeForm() {
    setShowForm(false);
    setForm({ brand: "", name: "", id: "", basePrice: "" });
    pickNew(null);
  }

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const brand = form.brand.trim();
    const name = form.name.trim();
    const basePrice = Number(form.basePrice);
    const id = form.id.trim().toLowerCase() || slugify(`${brand} ${name}`);

    if (!brand || !name) {
      setError("Merek dan nama model wajib diisi.");
      return;
    }

    if (!Number.isSafeInteger(basePrice) || basePrice < 0) {
      setError("Harga dasar harus berupa angka bulat 0 atau lebih.");
      return;
    }

    if (!/^[a-z0-9-]+$/.test(id)) {
      setError("ID hanya boleh berisi huruf kecil, angka, dan tanda minus.");
      return;
    }

    setSaving(true);

    try {
      const imageUrl = newFile ? await uploadImage(newFile) : undefined;

      await request("/api/admin/gadgets", {
        method: "POST",
        body: JSON.stringify({ brand, name, id, basePrice, imageUrl }),
      });

      closeForm();
      setNotice(`Model "${name}" berhasil ditambahkan.`);
      reload();
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  }

  async function patchGadget(body: Record<string, unknown>, message: string) {
    setError("");
    setNotice("");
    setSaving(true);

    try {
      await request("/api/admin/gadgets", {
        method: "PATCH",
        body: JSON.stringify(body),
      });

      setNotice(message);
      reload();
      return true;
    } catch (err) {
      fail(err);
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(gadget: Gadget) {
    const label = `${gadget.brand} ${gadget.name}`;

    const confirmed = window.confirm(
      `Hapus "${label}" secara permanen?\n\n` +
        (gadget.image_url
          ? "Fotonya juga akan dihapus dari penyimpanan.\n"
          : "") +
        "Tindakan ini tidak bisa dibatalkan."
    );

    if (!confirmed) return;

    setError("");
    setNotice("");
    setSaving(true);

    try {
      const result = await request<{
        hadImage?: boolean;
        imageDeleted?: boolean;
      }>("/api/admin/gadgets", {
        method: "DELETE",
        body: JSON.stringify({ id: gadget.id }),
      });

      if (editingId === gadget.id) cancelEdit();

      if (result.hadImage && !result.imageDeleted) {
        setNotice(
          `"${label}" dihapus, tetapi fotonya gagal dihapus dari penyimpanan. Hapus manual di Supabase Storage (bucket gadget-images) jika perlu.`
        );
      } else if (result.hadImage) {
        setNotice(`"${label}" dan fotonya berhasil dihapus.`);
      } else {
        setNotice(`"${label}" berhasil dihapus.`);
      }

      reload();
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(gadget: Gadget) {
    pickDraft(null);
    setEditingId(gadget.id);
    setDraft({
      brand: gadget.brand,
      name: gadget.name,
      basePrice: String(gadget.base_price),
    });
  }

  function cancelEdit() {
    pickDraft(null);
    setEditingId(null);
  }

  async function saveEdit(id: string) {
    const basePrice = Number(draft.basePrice);

    if (!draft.brand.trim() || !draft.name.trim()) {
      setError("Merek dan nama model wajib diisi.");
      return;
    }

    if (!Number.isSafeInteger(basePrice) || basePrice < 0) {
      setError("Harga dasar harus berupa angka bulat 0 atau lebih.");
      return;
    }

    let imageUrl: string | undefined;

    if (draftFile) {
      setError("");
      setSaving(true);
      try {
        imageUrl = await uploadImage(draftFile);
      } catch (err) {
        fail(err);
        setSaving(false);
        return;
      }
    }

    const ok = await patchGadget(
      {
        id,
        brand: draft.brand.trim(),
        name: draft.name.trim(),
        basePrice,
        ...(imageUrl ? { imageUrl } : {}),
      },
      "Perubahan berhasil disimpan."
    );

    if (ok) cancelEdit();
  }

  const keyword = search.trim().toLowerCase();
  const filtered = gadgets.filter((item) => {
    if (statusFilter === "active" && !item.is_active) return false;
    if (statusFilter === "inactive" && item.is_active) return false;
    return (
      !keyword ||
      item.brand.toLowerCase().includes(keyword) ||
      item.name.toLowerCase().includes(keyword) ||
      item.id.toLowerCase().includes(keyword)
    );
  });

  const activeCount = gadgets.filter((item) => item.is_active).length;
  const brandCount = new Set(gadgets.map((item) => item.brand.toLowerCase())).size;
  const noPhoto = gadgets.filter((item) => !item.image_url).length;

  const editInput = cx(inputClass, "h-8");

  return (
    <div className="space-y-6">
      {/* Ringkasan */}
      <Card className="grid grid-cols-2 gap-px overflow-hidden bg-adm-line lg:grid-cols-4">
        {[
          { label: "Total model", value: gadgets.length, note: `${formatNumber(brandCount)} merek` },
          { label: "Aktif di katalog", value: activeCount, note: "tampil ke pelanggan" },
          { label: "Nonaktif", value: gadgets.length - activeCount, note: "disembunyikan" },
          { label: "Belum ada foto", value: noPhoto, note: "tampil dengan ikon" },
        ].map((item) => (
          <div key={item.label} className="bg-adm-surface p-4 sm:p-5">
            <p className="text-[13px] font-medium text-adm-fg-2">{item.label}</p>
            {loading ? (
              <Skeleton className="mt-2.5 h-7 w-14" />
            ) : (
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-adm-fg">{formatNumber(item.value)}</p>
            )}
            <p className="mt-1 text-xs text-adm-fg-3">{item.note}</p>
          </div>
        ))}
      </Card>

      {/* Form tambah model */}
      {showForm && (
        <Card as="form" onSubmit={handleAdd} className="overflow-hidden">
          <CardHeader
            title="Tambah tipe HP baru"
            description="ID boleh dikosongkan, nanti dibuat otomatis dari merek dan nama. Merek baru otomatis muncul di katalog."
            actions={
              <button type="button" onClick={closeForm} aria-label="Tutup form" className={iconButtonClass}>
                <X className="size-4" />
              </button>
            }
          />
          <div className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="Merek">
                <input
                  className={inputClass}
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="Contoh: Apple"
                  maxLength={50}
                  disabled={saving}
                  autoFocus
                />
              </Field>
              <Field label="Nama model">
                <input
                  className={inputClass}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: iPhone 16"
                  maxLength={100}
                  disabled={saving}
                />
              </Field>
              <Field label="ID (opsional)" hint={form.brand || form.name ? `Otomatis: ${slugify(`${form.brand} ${form.name}`) || "–"}` : undefined}>
                <input
                  className={cx(inputClass, "font-mono text-[13px]")}
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  placeholder="otomatis"
                  maxLength={60}
                  disabled={saving}
                />
              </Field>
              <Field
                label="Harga dasar"
                hint={form.basePrice && Number(form.basePrice) >= 0 ? formatRupiah(Number(form.basePrice) || 0) : "Harga HP kondisi mulus"}
              >
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-adm-fg-3">Rp</span>
                  <input
                    className={cx(inputClass, "pl-9 tabular-nums")}
                    type="number"
                    min={0}
                    step={1}
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                    placeholder="8000000"
                    disabled={saving}
                  />
                </div>
              </Field>
            </div>

            <div>
              <span className="mb-1.5 block text-[13px] font-medium text-adm-fg">Foto HP (opsional)</span>
              <ImageField preview={newPreview} disabled={saving} onPick={pickNew} />
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-adm-line bg-adm-subtle px-5 py-3">
            <button type="button" onClick={closeForm} disabled={saving} className={buttonClass("secondary")}>
              Batal
            </button>
            <button type="submit" disabled={saving} className={buttonClass("primary")}>
              {saving ? "Menyimpan..." : "Simpan model"}
            </button>
          </div>
        </Card>
      )}

      {/* Pesan */}
      {error && (
        <Alert tone="danger" onClose={() => setError("")}>
          {error}
        </Alert>
      )}
      {notice && (
        <Alert tone="success" onClose={() => setNotice("")}>
          {notice}
        </Alert>
      )}

      {/* Tabel gadget */}
      <Card>
        <div className="flex flex-col gap-3 border-b border-adm-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchInput value={search} onChange={setSearch} placeholder="Cari merek, model, atau ID" className="sm:w-72" />
            <Segmented
              label="Filter status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: "Semua" },
                { value: "active", label: "Aktif" },
                { value: "inactive", label: "Nonaktif" },
              ]}
            />
          </div>
          {!showForm && (
            <button type="button" onClick={() => setShowForm(true)} className={buttonClass("primary")}>
              <Plus className="size-4" /> Tambah model
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Smartphone}
            title={gadgets.length === 0 ? "Belum ada model gadget" : "Tidak ada model yang cocok"}
            description={gadgets.length === 0 ? "Tambahkan model pertama agar tampil di katalog." : "Coba kata kunci atau filter lain."}
            action={
              gadgets.length === 0 ? (
                <button type="button" onClick={() => setShowForm(true)} className={buttonClass("primary")}>
                  <Plus className="size-4" /> Tambah model
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className={cx(tableClass, "min-w-[860px]")}>
              <thead className={theadClass}>
                <tr>
                  <th className={thClass}>Model</th>
                  <th className={thClass}>ID</th>
                  <th className={cx(thClass, "text-right")}>Harga dasar</th>
                  <th className={thClass}>Status</th>
                  <th className={cx(thClass, "text-right")}>
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((gadget) => {
                  const editing = editingId === gadget.id;

                  return (
                    <tr key={gadget.id} className={cx(trClass, editing && "bg-adm-subtle hover:bg-adm-subtle")}>
                      <td className={tdClass}>
                        {editing ? (
                          <div className="space-y-2">
                            <ImageField
                              preview={draftPreview}
                              current={gadget.image_url}
                              disabled={saving}
                              onPick={pickDraft}
                              compact
                            />
                            <div className="grid max-w-md grid-cols-2 gap-2">
                              <input
                                aria-label="Merek"
                                className={editInput}
                                value={draft.brand}
                                onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                                placeholder="Merek"
                              />
                              <input
                                aria-label="Nama model"
                                className={editInput}
                                value={draft.name}
                                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                                placeholder="Nama model"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            <Thumb src={gadget.image_url} alt={gadget.name} />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-adm-fg">{gadget.name}</p>
                              <p className="truncate text-xs text-adm-fg-3">{gadget.brand}</p>
                            </div>
                          </div>
                        )}
                      </td>

                      <td className={cx(tdClass, "font-mono text-xs text-adm-fg-2")}>{gadget.id}</td>

                      <td className={cx(tdClass, "text-right")}>
                        {editing ? (
                          <input
                            aria-label="Harga dasar"
                            className={cx(editInput, "ml-auto w-36 text-right tabular-nums")}
                            type="number"
                            min={0}
                            step={1}
                            value={draft.basePrice}
                            onChange={(e) => setDraft({ ...draft, basePrice: e.target.value })}
                          />
                        ) : (
                          <span className="font-medium tabular-nums text-adm-fg">{formatRupiah(gadget.base_price)}</span>
                        )}
                      </td>

                      <td className={tdClass}>
                        <div className="flex items-center gap-2.5">
                          <Switch
                            checked={gadget.is_active}
                            disabled={saving || editing}
                            label={gadget.is_active ? `Nonaktifkan ${gadget.name}` : `Aktifkan ${gadget.name}`}
                            onChange={(next) =>
                              patchGadget(
                                { id: gadget.id, isActive: next },
                                next ? `"${gadget.name}" diaktifkan.` : `"${gadget.name}" dinonaktifkan.`
                              )
                            }
                          />
                          <span className={cx("text-[13px]", gadget.is_active ? "text-adm-fg" : "text-adm-fg-3")}>
                            {gadget.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                        </div>
                      </td>

                      <td className={tdClass}>
                        <div className="flex justify-end gap-1">
                          {editing ? (
                            <>
                              <button type="button" disabled={saving} onClick={cancelEdit} className={buttonClass("secondary", "sm")}>
                                Batal
                              </button>
                              <button type="button" disabled={saving} onClick={() => saveEdit(gadget.id)} className={buttonClass("primary", "sm")}>
                                <Check className="size-3.5" /> Simpan
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => startEdit(gadget)}
                                aria-label={`Edit ${gadget.name}`}
                                title="Edit"
                                className={iconButtonClass}
                              >
                                <Pencil className="size-4" />
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleDelete(gadget)}
                                aria-label={`Hapus ${gadget.name}`}
                                title="Hapus"
                                className={cx(iconButtonClass, "hover:bg-adm-bad-soft hover:text-adm-bad")}
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && gadgets.length > 0 && (
          <div className="border-t border-adm-line px-5 py-3 text-xs text-adm-fg-3">
            Menampilkan {formatNumber(filtered.length)} dari {formatNumber(gadgets.length)} model
          </div>
        )}
      </Card>
    </div>
  );
}
