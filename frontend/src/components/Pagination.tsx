/**
 * Pagination Component
 * Results per page selector, page numbers, and navigation controls
 */

import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../types';

interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

const LIMIT_OPTIONS = [10, 25, 50];

export function Pagination({
  pagination,
  onPageChange,
  onLimitChange,
}: PaginationProps) {
  const { page, limit, total, total_pages } = pagination;

  // Calculate showing range
  const start = total === 0 ? 0 : (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  // Generate page numbers to display
  const getPageNumbers = (): (number | 'ellipsis')[] => {
    const pages: (number | 'ellipsis')[] = [];
    const maxVisiblePages = 5;

    if (total_pages <= maxVisiblePages) {
      for (let i = 1; i <= total_pages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      if (page > 3) {
        pages.push('ellipsis');
      }

      // Show pages around current
      const startPage = Math.max(2, page - 1);
      const endPage = Math.min(total_pages - 1, page + 1);

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }

      if (page < total_pages - 2) {
        pages.push('ellipsis');
      }

      // Always show last page
      if (total_pages > 1) {
        pages.push(total_pages);
      }
    }

    return pages;
  };

  const handleLimitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLimit = parseInt(e.target.value, 10);
    onLimitChange(newLimit);
    // Reset to page 1 when changing limit
    onPageChange(1);
  };

  // Don't render if no data
  if (total === 0) {
    return null;
  }

  const pageNumbers = getPageNumbers();

  return (
    <div className="pagination-container">
      <div className="pagination-info">
        <div className="pagination-select-wrapper">
          <label htmlFor="results-per-page" className="pagination-select-label">
            Results per page
          </label>
          <select
            id="results-per-page"
            className="pagination-select"
            value={limit}
            onChange={handleLimitChange}
          >
            {LIMIT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <span className="pagination-text">
          Showing {start}–{end} of {total} results
        </span>
      </div>

      <div className="pagination-controls">
        {/* Previous Button */}
        <button
          type="button"
          className="pagination-btn"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="pagination-icon" />
        </button>

        {/* Page Numbers */}
        {pageNumbers.map((pageNum, index) =>
          pageNum === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} className="pagination-btn" style={{ cursor: 'default' }}>
              ...
            </span>
          ) : (
            <button
              key={pageNum}
              type="button"
              className={`pagination-btn ${page === pageNum ? 'active' : ''}`}
              onClick={() => onPageChange(pageNum)}
              aria-label={`Page ${pageNum}`}
              aria-current={page === pageNum ? 'page' : undefined}
            >
              {pageNum}
            </button>
          )
        )}

        {/* Next Button */}
        <button
          type="button"
          className="pagination-btn"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= total_pages}
          aria-label="Next page"
        >
          <ChevronRight className="pagination-icon" />
        </button>
      </div>
    </div>
  );
}
