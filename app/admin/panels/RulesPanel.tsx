"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ChevronDown, Info, Pencil, Percent, Plus, Trash2, X } from "lucide-react";
import {
  groupDeductionRules,
  type DeductionRule,
  type DeductionSelection,
  type DeductionType,
} from "@/lib/price-calculator";
import { ApiError, formatNumber, formatRupiah, inputClass, request } from "./shared";
import {
  Alert,
  Badge,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Select,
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

/* --------------------------- Panel: Aturan Potongan ----------------------- */

type RuleForm = {
  groupName: string;
  label: string;
  type: DeductionType;
  value: string;
  selection: DeductionSelection;
  sortOrder: string;
};

const EMPTY_RULE_FORM: RuleForm = {
  groupName: "",
  label: "",
  type: "percent",
  value: "",
  selection: "single",
  sortOrder: "",
};

type RulePayload = {
  groupName: string;
  label: string;
  type: DeductionType;
  value: number;
  selection: DeductionSelection;
  sortOrder?: number;
};

function parseRuleForm(
  form: RuleForm
): { ok: false; error: string } | { ok: true; data: RulePayload } {
  const groupName = form.groupName.trim();
  const label = form.label.trim();

  if (!groupName || !label) {
    return { ok: false, error: "Grup dan nama kondisi wajib diisi." };
  }

  const value = Number(form.value);

  if (form.value.trim() === "" || !Number.isSafeInteger(value) || value < 0) {
    return {
      ok: false,
      error: "Nilai potongan harus berupa angka bulat 0 atau lebih.",
    };
  }

  if (form.type === "percent" && value > 100) {
    return { ok: false, error: "Potongan persen maksimal 100." };
  }

  let sortOrder: number | undefined;

  if (form.sortOrder.trim() !== "") {
    sortOrder = Number(form.sortOrder);

    if (!Number.isSafeInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) {
      return {
        ok: false,
        error: "Urutan harus berupa angka bulat 0 sampai 100000.",
      };
    }
  }

  return {
    ok: true,
    data: {
      groupName,
      label,
      type: form.type,
      value,
      selection: form.selection,
      sortOrder,
    },
  };
}

function describeRule(rule: DeductionRule) {
  return rule.type === "percent" ? `${rule.value}%` : formatRupiah(rule.value);
}

const MODE_LABEL: Record<DeductionSelection, string> = {
  single: "Pilih salah satu",
  multiple: "Boleh beberapa",
};

export function RulesPanel({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [rules, setRules] = useState<DeductionRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState<RuleForm>(EMPTY_RULE_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<RuleForm>(EMPTY_RULE_FORM);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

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

  useEffect(() => {
    let cancelled = false;

    request<{ rules: DeductionRule[] }>("/api/admin/deduction-rules")
      .then((data) => {
        if (cancelled) return;
        setRules(data.rules);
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

  async function mutate(action: () => Promise<unknown>, message: string) {
    setError("");
    setNotice("");
    setSaving(true);

    try {
      await action();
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

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = parseRuleForm(form);

    if (!parsed.ok) {
      setError(parsed.error);
      setNotice("");
      return;
    }

    const ok = await mutate(
      () =>
        request("/api/admin/deduction-rules", {
          method: "POST",
          body: JSON.stringify(parsed.data),
        }),
      `Aturan "${parsed.data.label}" berhasil ditambahkan.`
    );

    if (ok) {
      setForm(EMPTY_RULE_FORM);
      setShowForm(false);
    }
  }

  function startEdit(rule: DeductionRule) {
    setEditingId(rule.id);
    setDraft({
      groupName: rule.group_name,
      label: rule.label,
      type: rule.type,
      value: String(rule.value),
      selection: rule.selection,
      sortOrder: String(rule.sort_order),
    });
  }

  async function saveEdit(id: string) {
    const parsed = parseRuleForm(draft);

    if (!parsed.ok) {
      setError(parsed.error);
      setNotice("");
      return;
    }

    const ok = await mutate(
      () =>
        request("/api/admin/deduction-rules", {
          method: "PATCH",
          body: JSON.stringify({ id, ...parsed.data }),
        }),
      "Perubahan berhasil disimpan."
    );

    if (ok) setEditingId(null);
  }

  function toggleActive(rule: DeductionRule) {
    void mutate(
      () =>
        request("/api/admin/deduction-rules", {
          method: "PATCH",
          body: JSON.stringify({ id: rule.id, isActive: !rule.is_active }),
        }),
      rule.is_active ? `"${rule.label}" dinonaktifkan.` : `"${rule.label}" diaktifkan.`
    );
  }

  function remove(rule: DeductionRule) {
    if (!window.confirm(`Hapus aturan "${rule.label}"? Tindakan ini tidak bisa dibatalkan.`)) {
      return;
    }

    void mutate(
      () =>
        request(`/api/admin/deduction-rules?id=${encodeURIComponent(rule.id)}`, {
          method: "DELETE",
        }),
      `"${rule.label}" dihapus.`
    );
  }

  const groups = groupDeductionRules(rules);
  const activeCount = rules.filter((rule) => rule.is_active).length;
  const editInput = cx(inputClass, "h-8");

  return (
    <div className="space-y-6">
      {/* Ringkasan + tombol tambah */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <Card className="grid flex-1 grid-cols-3 gap-px overflow-hidden bg-adm-line">
          {[
            { label: "Total aturan", value: rules.length },
            { label: "Aturan aktif", value: activeCount },
            { label: "Grup kondisi", value: groups.length },
          ].map((item) => (
            <div key={item.label} className="bg-adm-surface p-4 sm:p-5">
              <p className="text-[13px] font-medium text-adm-fg-2">{item.label}</p>
              {loading ? (
                <Skeleton className="mt-2.5 h-7 w-12" />
              ) : (
                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-adm-fg">{formatNumber(item.value)}</p>
              )}
            </div>
          ))}
        </Card>

        {/* Penjelasan, bisa dibuka-tutup */}
        <details className="group rounded-xl border border-adm-info/25 bg-adm-info-soft lg:w-[420px]">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 text-sm font-medium text-adm-fg [&::-webkit-details-marker]:hidden">
            <Info className="size-4 shrink-0 text-adm-info" />
            <span className="flex-1">Cara kerja potongan</span>
            <ChevronDown className="size-4 text-adm-fg-3 transition-transform group-open:rotate-180" />
          </summary>
          <ul className="list-disc space-y-1.5 px-4 pb-4 pl-11 text-[13px] leading-5 text-adm-fg-2">
            <li>
              <strong className="font-medium text-adm-fg">Persen</strong> dihitung dari harga dasar model + tambahan memori.{" "}
              <strong className="font-medium text-adm-fg">Nominal</strong> langsung mengurangi harga dalam rupiah.
            </li>
            <li>
              <strong className="font-medium text-adm-fg">Pilih salah satu</strong>: pelanggan memilih satu kondisi per grup
              (mis. Layar normal / goresan / retak). <strong className="font-medium text-adm-fg">Boleh beberapa</strong>: boleh
              mencentang beberapa kondisi.
            </li>
            <li>Semua aturan dalam satu grup sebaiknya memakai mode yang sama. Aturan nonaktif tidak tampil di halaman cek harga.</li>
          </ul>
        </details>
      </div>

      {/* Form tambah */}
      {showForm ? (
        <Card as="form" onSubmit={handleAdd} className="overflow-hidden">
          <CardHeader
            title="Tambah aturan potongan"
            description="Ketik nama grup yang sudah ada untuk menambah kondisi ke grup itu, atau nama baru untuk membuat grup baru."
            actions={
              <button type="button" onClick={() => setShowForm(false)} aria-label="Tutup form" className={iconButtonClass}>
                <X className="size-4" />
              </button>
            }
          />
          <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Grup">
              <input
                className={inputClass}
                list="rule-groups"
                value={form.groupName}
                onChange={(e) => setForm({ ...form, groupName: e.target.value })}
                placeholder="Contoh: Layar"
                maxLength={50}
                disabled={saving}
                autoFocus
              />
            </Field>
            <Field label="Nama kondisi (minus)">
              <input
                className={inputClass}
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="Contoh: Retak atau rusak"
                maxLength={100}
                disabled={saving}
              />
            </Field>
            <Field label="Jenis potongan">
              <Select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as DeductionType })}
                disabled={saving}
              >
                <option value="percent">Persentase (%)</option>
                <option value="fixed">Nominal (Rp)</option>
              </Select>
            </Field>
            <Field
              label={`Nilai potongan ${form.type === "percent" ? "(%)" : "(Rp)"}`}
              hint={form.type === "fixed" && form.value ? formatRupiah(Number(form.value) || 0) : undefined}
            >
              <input
                className={cx(inputClass, "tabular-nums")}
                type="number"
                min={0}
                max={form.type === "percent" ? 100 : undefined}
                step={1}
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                placeholder={form.type === "percent" ? "10" : "500000"}
                disabled={saving}
              />
            </Field>
            <Field label="Mode pilihan">
              <Select
                value={form.selection}
                onChange={(e) => setForm({ ...form, selection: e.target.value as DeductionSelection })}
                disabled={saving}
              >
                <option value="single">Pilih salah satu</option>
                <option value="multiple">Boleh beberapa</option>
              </Select>
            </Field>
            <Field label="Urutan (opsional)" hint="Kosongkan agar otomatis di paling akhir.">
              <input
                className={cx(inputClass, "tabular-nums")}
                type="number"
                min={0}
                step={1}
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                placeholder="otomatis"
                disabled={saving}
              />
            </Field>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-adm-line bg-adm-subtle px-5 py-3">
            <button type="button" onClick={() => setShowForm(false)} disabled={saving} className={buttonClass("secondary")}>
              Batal
            </button>
            <button type="submit" disabled={saving} className={buttonClass("primary")}>
              {saving ? "Menyimpan..." : "Simpan aturan"}
            </button>
          </div>
        </Card>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] text-adm-fg-2">
            {loading ? "Memuat aturan..." : `${formatNumber(groups.length)} grup kondisi, diurutkan seperti di halaman cek harga.`}
          </p>
          <button type="button" onClick={() => setShowForm(true)} className={buttonClass("primary")}>
            <Plus className="size-4" /> Tambah aturan
          </button>
        </div>
      )}

      <datalist id="rule-groups">
        {groups.map((group) => (
          <option key={group.name} value={group.name} />
        ))}
      </datalist>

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

      {/* Daftar aturan per grup */}
      {loading ? (
        <Card className="space-y-3 p-5">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </Card>
      ) : groups.length === 0 ? (
        <Card>
          <EmptyState
            icon={Percent}
            title="Belum ada aturan potongan"
            description="Tambahkan kondisi seperti layar retak atau baterai lemah agar harga otomatis menyesuaikan."
            action={
              <button type="button" onClick={() => setShowForm(true)} className={buttonClass("primary")}>
                <Plus className="size-4" /> Tambah aturan
              </button>
            }
          />
        </Card>
      ) : (
        groups.map((group) => {
          const active = group.rules.filter((rule) => rule.is_active).length;
          return (
            <Card key={group.name}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-adm-line px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <h2 className="text-[15px] font-semibold text-adm-fg">{group.name}</h2>
                  <Badge dot={false}>{MODE_LABEL[group.mode]}</Badge>
                </div>
                <span className="text-xs text-adm-fg-3">
                  {formatNumber(active)} dari {formatNumber(group.rules.length)} aktif
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className={cx(tableClass, "min-w-[760px]")}>
                  <thead className={theadClass}>
                    <tr>
                      <th className={cx(thClass, "w-16")}>Urutan</th>
                      <th className={thClass}>Kondisi</th>
                      <th className={cx(thClass, "text-right")}>Potongan</th>
                      <th className={thClass}>Mode</th>
                      <th className={thClass}>Status</th>
                      <th className={cx(thClass, "text-right")}>
                        <span className="sr-only">Aksi</span>
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {group.rules.map((rule) => {
                      const editing = editingId === rule.id;

                      return (
                        <tr key={rule.id} className={cx(trClass, editing && "bg-adm-subtle hover:bg-adm-subtle")}>
                          <td className={cx(tdClass, "tabular-nums text-adm-fg-3")}>
                            {editing ? (
                              <input
                                aria-label="Urutan"
                                className={cx(editInput, "w-20 tabular-nums")}
                                type="number"
                                min={0}
                                step={1}
                                value={draft.sortOrder}
                                onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })}
                              />
                            ) : (
                              rule.sort_order
                            )}
                          </td>

                          <td className={tdClass}>
                            {editing ? (
                              <div className="grid max-w-sm gap-2">
                                <input
                                  aria-label="Nama kondisi"
                                  className={editInput}
                                  value={draft.label}
                                  onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                                  placeholder="Nama kondisi"
                                />
                                <input
                                  aria-label="Grup"
                                  className={editInput}
                                  list="rule-groups"
                                  value={draft.groupName}
                                  onChange={(e) => setDraft({ ...draft, groupName: e.target.value })}
                                  placeholder="Grup"
                                />
                              </div>
                            ) : (
                              <span className={cx("font-medium", rule.is_active ? "text-adm-fg" : "text-adm-fg-3")}>{rule.label}</span>
                            )}
                          </td>

                          <td className={cx(tdClass, "text-right")}>
                            {editing ? (
                              <div className="ml-auto flex w-48 gap-2">
                                <Select
                                  aria-label="Jenis potongan"
                                  className="w-20 shrink-0 [&_select]:h-8"
                                  value={draft.type}
                                  onChange={(e) => setDraft({ ...draft, type: e.target.value as DeductionType })}
                                >
                                  <option value="percent">%</option>
                                  <option value="fixed">Rp</option>
                                </Select>
                                <input
                                  aria-label="Nilai potongan"
                                  className={cx(editInput, "text-right tabular-nums")}
                                  type="number"
                                  min={0}
                                  step={1}
                                  value={draft.value}
                                  onChange={(e) => setDraft({ ...draft, value: e.target.value })}
                                />
                              </div>
                            ) : (
                              <span className="font-medium tabular-nums text-adm-bad">− {describeRule(rule)}</span>
                            )}
                          </td>

                          <td className={cx(tdClass, "text-adm-fg-2")}>
                            {editing ? (
                              <Select
                                aria-label="Mode pilihan"
                                className="w-40 [&_select]:h-8"
                                value={draft.selection}
                                onChange={(e) => setDraft({ ...draft, selection: e.target.value as DeductionSelection })}
                              >
                                <option value="single">Pilih salah satu</option>
                                <option value="multiple">Boleh beberapa</option>
                              </Select>
                            ) : (
                              MODE_LABEL[rule.selection]
                            )}
                          </td>

                          <td className={tdClass}>
                            <div className="flex items-center gap-2.5">
                              <Switch
                                checked={rule.is_active}
                                disabled={saving || editing}
                                label={rule.is_active ? `Nonaktifkan ${rule.label}` : `Aktifkan ${rule.label}`}
                                onChange={() => toggleActive(rule)}
                              />
                              <span className={cx("text-[13px]", rule.is_active ? "text-adm-fg" : "text-adm-fg-3")}>
                                {rule.is_active ? "Aktif" : "Nonaktif"}
                              </span>
                            </div>
                          </td>

                          <td className={tdClass}>
                            <div className="flex justify-end gap-1">
                              {editing ? (
                                <>
                                  <button type="button" disabled={saving} onClick={() => setEditingId(null)} className={buttonClass("secondary", "sm")}>
                                    Batal
                                  </button>
                                  <button type="button" disabled={saving} onClick={() => saveEdit(rule.id)} className={buttonClass("primary", "sm")}>
                                    <Check className="size-3.5" /> Simpan
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => startEdit(rule)}
                                    aria-label={`Edit ${rule.label}`}
                                    title="Edit"
                                    className={iconButtonClass}
                                  >
                                    <Pencil className="size-4" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() => remove(rule)}
                                    aria-label={`Hapus ${rule.label}`}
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
            </Card>
          );
        })
      )}
    </div>
  );
}
