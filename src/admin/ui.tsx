import { ReactNode, useEffect, useMemo, useState } from 'react';
import { X, Search, ChevronDown, Loader2, Inbox } from 'lucide-react';
import { toPersianDigits } from '../data/catalog';

export const cx = (...classes: (string | false | null | undefined)[]) =>
  classes.filter(Boolean).join(' ');

/* ------------------------------- layouts ------------------------------- */

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h1 className="text-[20px] font-extrabold text-[#111111]">{title}</h1>
        {description && <p className="text-[12px] text-[#777777] mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className,
  title,
  actions,
  description,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={cx('bg-white border border-[#EAEAEA]', className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#F0F0F0]">
          <div>
            {title && <h2 className="text-[13px] font-bold text-[#111111]">{title}</h2>}
            {description && <p className="text-[11px] text-[#888888] mt-0.5">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/* ------------------------------- controls ------------------------------ */

const BTN_BASE =
  'inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  children,
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md';
  loading?: boolean;
}) {
  const variants = {
    primary: 'bg-[#111111] text-white hover:bg-[#2B2B2B]',
    outline: 'border border-[#D8D8D8] text-[#222222] bg-white hover:border-[#111111]',
    ghost: 'text-[#555555] hover:bg-[#F4F4F4] hover:text-[#111111]',
    danger: 'bg-[#C0264E] text-white hover:bg-[#A11F41]',
    success: 'bg-[#1F6B3B] text-white hover:bg-[#175229]',
  } as const;
  const sizes = { sm: 'px-2.5 py-1.5 text-[11px]', md: 'px-4 py-2.5' } as const;
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(BTN_BASE, variants[variant], sizes[size], className)}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx('block', className)}>
      <span className="block text-[12px] font-medium text-[#444444] mb-1.5">
        {label}
        {required && <span className="text-[#C0264E]"> *</span>}
      </span>
      {children}
      {hint && !error && <span className="block text-[11px] text-[#999999] mt-1">{hint}</span>}
      {error && <span className="block text-[11px] text-[#C0264E] mt-1">{error}</span>}
    </label>
  );
}

const inputClass =
  'w-full px-3 py-2.5 border border-[#DCDCDC] bg-white text-[12px] focus:outline-none focus:border-[#111111] placeholder:text-[#AAAAAA]';

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputClass, props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputClass, 'leading-relaxed', props.className)} />;
}

export function Select({
  options,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  options: { value: string; label: string }[];
}) {
  return (
    <select {...props} className={cx(inputClass, 'cursor-pointer', props.className)}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-start gap-3 text-right w-full cursor-pointer"
    >
      <span
        className={cx(
          'relative w-10 h-5 shrink-0 mt-0.5 transition-colors',
          checked ? 'bg-[#1F6B3B]' : 'bg-[#D6D6D6]'
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 w-4 h-4 bg-white transition-all',
            checked ? 'left-0.5' : 'right-0.5'
          )}
        />
      </span>
      <span>
        <span className="block text-[12px] font-medium text-[#222222]">{label}</span>
        {description && <span className="block text-[11px] text-[#888888] mt-0.5">{description}</span>}
      </span>
    </button>
  );
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode;
  tone?: 'neutral' | 'success' | 'danger' | 'warn' | 'info' | 'purple';
}) {
  const tones = {
    neutral: 'bg-[#F4F4F4] text-[#444444] border-[#E7E7E7]',
    success: 'bg-[#F1F8F3] text-[#1F6B3B] border-[#CFE6D6]',
    danger: 'bg-[#FDF2F5] text-[#9B2347] border-[#F5D9E1]',
    warn: 'bg-[#FFF7EA] text-[#8A5300] border-[#F3E0BE]',
    info: 'bg-[#EFF5FF] text-[#1B4C87] border-[#CFE0F5]',
    purple: 'bg-[#F7F3FB] text-[#5B3A78] border-[#E4D7F0]',
  } as const;
  return (
    <span className={cx('inline-flex items-center px-2 py-0.5 border text-[11px] whitespace-nowrap', tones[tone])}>
      {children}
    </span>
  );
}

/* -------------------------------- table -------------------------------- */

export function DataTable<T>({
  rows,
  columns,
  loading,
  emptyTitle = 'موردی یافت نشد',
  emptyHint,
  rowKey,
  onRowClick,
}: {
  rows: T[];
  columns: {
    key: string;
    header: string;
    className?: string;
    render: (row: T) => ReactNode;
  }[];
  loading?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
}) {
  if (loading) {
    return (
      <div className="py-16 text-center text-[12px] text-[#888888] flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" /> در حال بارگذاری…
      </div>
    );
  }
  if (!rows.length) {
    return (
      <div className="py-16 text-center">
        <Inbox className="w-8 h-8 mx-auto text-[#C9C9C9] mb-2" />
        <p className="text-[13px] font-semibold text-[#333333]">{emptyTitle}</p>
        {emptyHint && <p className="text-[11px] text-[#888888] mt-1">{emptyHint}</p>}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-right">
        <thead>
          <tr className="bg-[#FAFAFA] border-b border-[#EFEFEF]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cx(
                  'px-3 py-2.5 text-[11px] font-semibold text-[#777777] whitespace-nowrap',
                  col.className
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F3F3F3]">
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cx('transition-colors', onRowClick && 'cursor-pointer hover:bg-[#FAFAFA]')}
            >
              {columns.map((col) => (
                <td key={col.key} className={cx('px-3 py-3 text-[12px] text-[#333333] align-middle', col.className)}>
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return <div className="px-4 py-3 text-[11px] text-[#888888]">مجموع: {toPersianDigits(total)} مورد</div>;
  }
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-[#F0F0F0]">
      <span className="text-[11px] text-[#888888] tabular-fa">
        صفحه {toPersianDigits(page)} از {toPersianDigits(totalPages)} · {toPersianDigits(total)} مورد
      </span>
      <div className="flex gap-1.5">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          قبلی
        </Button>
        <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
          بعدی
        </Button>
      </div>
    </div>
  );
}

/* -------------------------------- modal -------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = 'max-w-[640px]',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] bg-black/45 flex items-start justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={cx('w-full bg-white my-8 shadow-2xl', width)}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#EFEFEF] sticky top-0 bg-white z-10">
          <h2 className="text-[14px] font-bold text-[#111111]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="p-1.5 text-[#666666] hover:bg-[#F4F4F4] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="px-5 py-3.5 border-t border-[#EFEFEF] bg-[#FAFAFA] flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'تأیید و ادامه',
  tone = 'danger',
  loading,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      width="max-w-[420px]"
      footer={
        <>
          <Button variant="outline" onClick={onClose} size="sm">
            انصراف
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={loading} size="sm">
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-[12px] text-[#444444] leading-relaxed">{message}</p>
    </Modal>
  );
}

/* ------------------------------ charts -------------------------------- */

export function RevenueBarChart({
  data,
}: {
  data: { day: string; revenue: number; orders: number }[];
}) {
  const max = useMemo(() => Math.max(1, ...data.map((d) => d.revenue)), [data]);
  if (!data.length) {
    return <p className="py-12 text-center text-[12px] text-[#888888]">داده‌ای برای نمایش وجود ندارد</p>;
  }
  return (
    <div className="flex items-end gap-1 h-[160px] px-1" dir="ltr">
      {data.map((point) => {
        const height = Math.max(4, Math.round((point.revenue / max) * 140));
        return (
          <div key={point.day} className="flex-1 flex flex-col items-center justify-end group relative min-w-[6px]">
            <span className="absolute -top-6 hidden group-hover:block bg-[#111111] text-white text-[10px] px-1.5 py-0.5 whitespace-nowrap z-10 tabular-fa">
              {point.revenue.toLocaleString('en-US')} ت
            </span>
            <div
              className="w-full bg-[#111111] hover:bg-[#F04D7D] transition-colors"
              style={{ height }}
            />
          </div>
        );
      })}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'جستجو…',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <Search className="w-3.5 h-3.5 text-[#999999] absolute right-3 top-1/2 -translate-y-1/2" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full sm:w-[240px] pr-8 pl-3 py-2 border border-[#DCDCDC] text-[12px] focus:outline-none focus:border-[#111111]"
      />
    </div>
  );
}

export function useDebounced<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function TabBar({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: string; label: string; count?: number }[];
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          type="button"
          onClick={() => onChange(tab.key)}
          className={cx(
            'px-3 py-1.5 text-[12px] font-medium transition-colors cursor-pointer',
            active === tab.key ? 'bg-[#111111] text-white' : 'bg-[#F4F4F4] text-[#444444] hover:bg-[#E9E9E9]'
          )}
        >
          {tab.label}
          {typeof tab.count === 'number' && (
            <span className="mr-1.5 tabular-fa text-[10px] opacity-80">({toPersianDigits(tab.count)})</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Dropdown({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [open]);
  return (
    <div className="relative" onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-1 text-[12px] text-[#444444] hover:text-[#111111] cursor-pointer"
      >
        {label}
        <ChevronDown className="w-3 h-3" />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 bg-white border border-[#EAEAEA] shadow-lg z-40 min-w-[140px] py-1">
          {children}
        </div>
      )}
    </div>
  );
}
