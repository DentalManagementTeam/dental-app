import React from 'react';

export interface PaginationProps {
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function pageCount(totalRecords: number, pageSize: number): number {
  return Math.max(1, Math.ceil(totalRecords / pageSize));
}

export const Pagination: React.FC<PaginationProps> = ({ page, pages, onPageChange, disabled = false }) => (
  <>
    <button type="button" disabled={disabled || page <= 1} onClick={() => onPageChange(page - 1)} className="h-8 px-2 text-xs disabled:opacity-40">Prev</button>
    <button type="button" disabled={disabled || page >= pages} onClick={() => onPageChange(page + 1)} className="h-8 px-2 text-xs disabled:opacity-40">Next</button>
  </>
);
