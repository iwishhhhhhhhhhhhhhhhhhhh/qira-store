"use client";

/*
 * Komponen tampilan dashboard admin. Semua warna memakai token "adm-*"
 * (lihat app/globals.css) supaya mode terang dan gelap selalu seragam.
 */

import { useEffect, useRef, type FormEvent, type ReactNode, type SelectHTMLAttributes } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Info,
  Minus,
  Search,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { inputClass, type Tone } from "./shared";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/* --------------------------------- Tombol --------------------------------- */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

const BUTTON_SIZE: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 px-2.5 text-[13px]",
  md: "h-9 gap-2 px-3.5 text-sm",
};

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-adm-primary text-adm-on-primary shadow-xs hover:bg-adm-primary-hover",
  secondary:
    "border border-adm-line-strong bg-adm-surface text-adm-fg shadow-xs hover:bg-adm-hover",
  ghost: "text-adm-fg-2 hover:bg-adm-hover hover:text-adm-fg",
  danger:
    "border border-adm-line-strong bg-adm-surface text-adm-bad shadow-xs hover:border-adm-bad/40 hover:bg-adm-bad-soft",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "md") {
  return cx(
    "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg font-medium outline-none transition-colors",
    "focus-visible:ring-3 focus-visible:ring-adm-accent/30 disabled:pointer-events-none disabled:opacity-50",
    BUTTON_SIZE[size],
    BUTTON_VARIANT[variant]
  );
}

export const iconButtonClass = cx(
  "inline-flex size-8 shrink-0 items-center justify-center rounded-md text-adm-fg-2 outline-none transition-colors",
  "hover:bg-adm-hover hover:text-adm-fg focus-visible:ring-3 focus-visible:ring-adm-accent/30 disabled:pointer-events-none disabled:opacity-40"
);

/* ---------------------------------- Kartu --------------------------------- */

export function Card({
  children,
  className,
  as: Tag = "section",
  onSubmit,
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "form" | "article";
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const classes = cx(
    "min-w-0 rounded-xl border border-adm-line bg-adm-surface shadow-[0_1px_2px_rgb(20_18_16/0.04)]",
    className
  );

  if (Tag === "form") {
    return (
      <form onSubmit={onSubmit} className={classes}>
        {children}
      </form>
    );
  }

  return <Tag className={classes}>{children}</Tag>;
}

export function CardHeader({
  title,
  description,
  actions,
  icon: Icon,
  divider = true,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  icon?: LucideIcon;
  divider?: boolean;
}) {
  return (
    <div
      className={cx(
        "flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 pt-4",
        divider ? "border-b border-adm-line pb-4" : "pb-1"
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="mt-0.5 grid size-7 shrink-0 place-content-center rounded-md border border-adm-line bg-adm-subtle text-adm-fg-2">
            <Icon className="size-3.5" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-6 text-adm-fg">{title}</h2>
          {description && (
            <p className="mt-0.5 max-w-prose text-[13px] leading-5 text-adm-fg-2">{description}</p>
          )}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ------------------------------- Lencana ---------------------------------- */

const TONE_BADGE: Record<Tone, string> = {
  neutral: "bg-adm-hover text-adm-fg-2",
  success: "bg-adm-ok-soft text-adm-ok",
  warning: "bg-adm-warn-soft text-adm-warn",
  danger: "bg-adm-bad-soft text-adm-bad",
  info: "bg-adm-info-soft text-adm-info",
  accent: "bg-adm-accent-soft text-adm-accent-fg",
};

export const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-adm-fg-3",
  success: "bg-adm-ok",
  warning: "bg-adm-warn",
  danger: "bg-adm-bad",
  info: "bg-adm-info",
  accent: "bg-adm-accent",
};

export function Badge({
  tone = "neutral",
  dot = true,
  children,
  className,
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex h-[22px] items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-xs font-medium",
        TONE_BADGE[tone],
        className
      )}
    >
      {dot && <span className={cx("size-1.5 shrink-0 rounded-full", TONE_DOT[tone])} />}
      {children}
    </span>
  );
}

/* --------------------------------- Pesan ---------------------------------- */

const ALERT_STYLE: Record<"danger" | "success" | "info" | "warning", { Icon: LucideIcon; box: string; icon: string }> = {
  danger: { Icon: CircleAlert, box: "border-adm-bad/25 bg-adm-bad-soft", icon: "text-adm-bad" },
  success: { Icon: CircleCheck, box: "border-adm-ok/25 bg-adm-ok-soft", icon: "text-adm-ok" },
  info: { Icon: Info, box: "border-adm-info/25 bg-adm-info-soft", icon: "text-adm-info" },
  warning: { Icon: TriangleAlert, box: "border-adm-warn/25 bg-adm-warn-soft", icon: "text-adm-warn" },
};

export function Alert({
  tone = "danger",
  title,
  children,
  onClose,
  className,
}: {
  tone?: keyof typeof ALERT_STYLE;
  title?: ReactNode;
  children?: ReactNode;
  onClose?: () => void;
  className?: string;
}) {
  const style = ALERT_STYLE[tone];
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx("flex items-start gap-3 rounded-lg border px-4 py-3 text-sm", style.box, className)}
    >
      <style.Icon className={cx("mt-0.5 size-4 shrink-0", style.icon)} />
      <div className="min-w-0 flex-1 leading-5 text-adm-fg">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={title ? "mt-0.5 text-adm-fg-2" : ""}>{children}</div>}
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup pesan"
          className="-m-1 rounded p-1 text-adm-fg-3 transition-colors hover:text-adm-fg"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

/* ------------------------------ Status kosong ----------------------------- */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      <span className="mb-3 grid size-10 place-content-center rounded-full border border-adm-line bg-adm-subtle text-adm-fg-3">
        <Icon className="size-[18px]" />
      </span>
      <p className="text-sm font-medium text-adm-fg">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] leading-5 text-adm-fg-2">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-md bg-adm-hover", className)} />;
}

/* --------------------------------- Form ----------------------------------- */

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("block min-w-0", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-adm-fg">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-4 text-adm-fg-3">{hint}</span>}
    </label>
  );
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cx("relative min-w-0", className)}>
      <select {...props} className={cx(inputClass, "appearance-none pr-8")}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-adm-fg-3" />
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={cx("relative min-w-0", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-adm-fg-3" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cx(inputClass, "pl-9 [&::-webkit-search-cancel-button]:hidden")}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Hapus pencarian"
          className="absolute right-2 top-1/2 grid size-5 -translate-y-1/2 place-content-center rounded text-adm-fg-3 hover:text-adm-fg"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  disabled,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full outline-none transition-colors",
        "focus-visible:ring-3 focus-visible:ring-adm-accent/30 disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-adm-ok" : "bg-adm-line-strong"
      )}
    >
      <span
        className={cx(
          "size-4 rounded-full bg-white shadow-sm transition-transform duration-200",
          checked ? "translate-x-[18px]" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

/* --------------------------- Pilihan bersegmen ---------------------------- */

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: ReactNode }[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg border border-adm-line bg-adm-subtle p-0.5">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cx(
              "h-7 rounded-md px-3 text-[13px] font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-adm-accent/30",
              active
                ? "bg-adm-surface text-adm-fg shadow-xs ring-1 ring-adm-line"
                : "text-adm-fg-2 hover:text-adm-fg"
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------- Tab garis -------------------------------- */

export function Tabs<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; count?: number }[];
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="-mb-px flex gap-5 overflow-x-auto">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cx(
              "flex shrink-0 items-center gap-2 border-b-2 pb-3 pt-1 text-sm font-medium outline-none transition-colors focus-visible:text-adm-fg",
              active
                ? "border-adm-accent text-adm-fg"
                : "border-transparent text-adm-fg-2 hover:border-adm-line-strong hover:text-adm-fg"
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={cx(
                  "min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums leading-5",
                  active ? "bg-adm-accent-soft text-adm-accent-fg" : "bg-adm-hover text-adm-fg-2"
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ----------------------------- Perubahan angka ---------------------------- */

// Naik/turun dibanding periode sebelumnya. Warna = arah × apakah naik itu baik.
export function Delta({
  now,
  before,
  invert = false,
}: {
  now: number;
  before: number | null | undefined;
  invert?: boolean;
}) {
  if (before === null || before === undefined) return null;

  if (!before) {
    if (!now) return <DeltaChip tone="neutral" Icon={Minus} text="0%" />;
    return <DeltaChip tone="success" Icon={ArrowUpRight} text="Baru" />;
  }

  const change = (now - before) / before;
  if (Math.abs(change) < 0.005) return <DeltaChip tone="neutral" Icon={Minus} text="0%" />;

  const good = invert ? change < 0 : change > 0;
  return (
    <DeltaChip
      tone={good ? "success" : "danger"}
      Icon={change > 0 ? ArrowUpRight : ArrowDownRight}
      text={`${Math.abs(Math.round(change * 100))}%`}
    />
  );
}

function DeltaChip({ tone, Icon, text }: { tone: Tone; Icon: LucideIcon; text: string }) {
  return (
    <span
      className={cx(
        "inline-flex h-5 items-center gap-0.5 rounded px-1.5 text-xs font-medium tabular-nums",
        TONE_BADGE[tone]
      )}
    >
      <Icon className="size-3" />
      {text}
    </span>
  );
}

/* ------------------------- Tutup saat klik di luar ------------------------ */

export function useDismiss(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointer(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return ref;
}

/* --------------------------------- Tabel ---------------------------------- */

export const tableClass = "w-full text-left text-sm";
export const theadClass = "border-b border-adm-line bg-adm-subtle";
export const thClass = "h-9 whitespace-nowrap px-4 text-xs font-medium text-adm-fg-3";
export const tdClass = "px-4 py-3 align-middle";
export const trClass = "border-b border-adm-line transition-colors last:border-0 hover:bg-adm-subtle";
