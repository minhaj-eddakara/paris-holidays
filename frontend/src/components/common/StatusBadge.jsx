import React from 'react';

const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-200',
  CANCELLED: 'bg-slate-100 text-slate-700 border-slate-300',
  COMPLETED: 'bg-sky-50 text-sky-800 border-sky-200',
  AVAILABLE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  BOOKED: 'bg-rose-50 text-rose-800 border-rose-200',
  MAINTENANCE: 'bg-slate-100 text-slate-700 border-slate-300',
  UNAVAILABLE: 'bg-slate-100 text-slate-700 border-slate-300',
};

const LABELS = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
  AVAILABLE: 'Available',
  BOOKED: 'Booked',
  MAINTENANCE: 'Maintenance',
  UNAVAILABLE: 'Unavailable',
};

export default function StatusBadge({ status, className = '' }) {
  const key = String(status || '').toUpperCase();
  const styles = STATUS_STYLES[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 font-ui text-[11px] font-semibold uppercase tracking-wide ${styles} ${className}`}
    >
      {LABELS[key] || status}
    </span>
  );
}
