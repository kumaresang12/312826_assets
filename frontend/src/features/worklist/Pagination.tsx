import type { PaginationResponse } from "../../types";

interface PaginationProps {
  pagination: PaginationResponse;
  pageSizeLabel: string;
  pageSizeOptions: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  summaryText?: string;
}

export function Pagination({ pagination, pageSizeLabel, pageSizeOptions, onPageChange, onPageSizeChange, summaryText }: PaginationProps) {
  const pages = Array.from({ length: pagination.totalPages }, (_, index) => index + 1);
  return (
    <div className="pagination-row">
      <div className="page-size-control">
        <span>{summaryText ?? `Showing ${pagination.startItem}–${pagination.endItem} of ${pagination.totalItems} results`}</span>
        <label htmlFor={`${pageSizeLabel.replace(/\s+/g, "-")}-select`}>{pageSizeLabel}</label>
        <select
          id={`${pageSizeLabel.replace(/\s+/g, "-")}-select`}
          value={pagination.pageSize}
          onChange={(event) => onPageSizeChange(Number(event.target.value))}
        >
          {pageSizeOptions.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>
      <div className="page-buttons" aria-label="Pagination">
        <button className="page-button" type="button" disabled={pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)}>‹</button>
        {pages.map((page) => (
          <button key={page} className={`page-button${page === pagination.page ? " active" : ""}`} type="button" onClick={() => onPageChange(page)}>
            {page}
          </button>
        ))}
        <button className="page-button" type="button" disabled={pagination.page >= pagination.totalPages} onClick={() => onPageChange(pagination.page + 1)}>›</button>
      </div>
    </div>
  );
}
