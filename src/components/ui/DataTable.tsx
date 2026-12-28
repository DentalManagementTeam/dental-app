import React from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
  selectedKey?: string | number | null;
  loading?: boolean;
  emptyText?: string;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  selectedKey = null,
  loading = false,
  emptyText = 'No records found.',
}: DataTableProps<T>) {
  return (
    <table className="w-full text-left text-[13px]">
      <thead className="bg-slate-100 text-[11px] uppercase tracking-wide text-slate-500">
        <tr>
          {columns.map(column => <th key={column.key} className={`px-3 py-2 ${column.className ?? ''}`}>{column.header}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => {
          const key = rowKey(row);
          return (
            <tr
              key={key}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-t border-slate-100 ${onRowClick ? 'cursor-pointer hover:bg-[#edf7f2]' : ''} ${key === selectedKey ? 'bg-[#edf7f2]' : ''}`}
            >
              {columns.map(column => <td key={column.key} className={`px-3 py-2 ${column.className ?? ''}`}>{column.render(row)}</td>)}
            </tr>
          );
        })}
        {rows.length === 0 && (
          <tr>
            <td colSpan={columns.length} className="px-3 py-6 text-center text-xs text-slate-500">
              {loading ? 'Loading…' : emptyText}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
