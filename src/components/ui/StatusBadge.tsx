import React from 'react';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const toneClass: Record<StatusTone, string> = {
  success: 'bg-[#05825D] text-white',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-rose-100 text-rose-700',
  info: 'bg-[#edf7f2] text-[#05825D]',
  neutral: 'bg-slate-200 text-slate-600',
};

export interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone = 'neutral' }) => (
  <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${toneClass[tone]}`}>{label}</span>
);

/** RecordStatusId from the API: 2 is Inactive, every other value is shown as Active. */
export const RecordStatusBadge: React.FC<{ status: number }> = ({ status }) => {
  const active = status !== 2;
  return <StatusBadge label={active ? 'Active' : 'Inactive'} tone={active ? 'success' : 'neutral'} />;
};
