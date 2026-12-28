import React from 'react';

export interface DateRange {
  from: string;
  to: string;
}

export interface DateRangeFilterProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  label?: string;
}

const field = 'h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-900';

/** Dates are yyyy-MM-dd strings. The other bound moves so From can never be after To. */
export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({ value, onChange, label = 'Date' }) => (
  <div className="flex items-center gap-1 text-xs text-slate-600">
    <span className="font-semibold text-[#053824]">{label}</span>
    <input
      type="date"
      aria-label={`${label} from`}
      className={field}
      value={value.from}
      max={value.to || undefined}
      onChange={event => {
        const from = event.target.value;
        onChange({ from, to: value.to && from && from > value.to ? from : value.to });
      }}
    />
    <span>to</span>
    <input
      type="date"
      aria-label={`${label} to`}
      className={field}
      value={value.to}
      min={value.from || undefined}
      onChange={event => {
        const to = event.target.value;
        onChange({ from: value.from && to && to < value.from ? to : value.from, to });
      }}
    />
  </div>
);
