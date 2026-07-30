import { BASE } from "../api-client";
import type { PaginationInfo } from "../types";

interface PaginationProps {
  pagination: PaginationInfo;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

export default function Pagination({
  pagination,
  onPageChange,
  onLimitChange,
}: PaginationProps) {
  const { currentPage, totalPages, totalResults, resultsPerPage } = pagination;

  const startItem = (currentPage - 1) * resultsPerPage + 1;
  const endItem = Math.min(currentPage * resultsPerPage, totalResults);

  // Generate page numbers to show
  const getPageNumbers = (): number[] => {
    const pages: number[] = [];
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="pagination-container">
      <div className="pagination-info">
        <span className="pagination-text">
          Showing {startItem}–{endItem} of {totalResults} results
        </span>
        <div className="pagination-select-container">
          <span className="pagination-select-label">Results per page</span>
          <select
            className="pagination-select"
            value={resultsPerPage}
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      <div className="pagination-controls">
        <button
          className="pagination-btn"
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
        >
          <img
            src={`${BASE}/icons/svg-19.svg`}
            alt=""
            width="16"
            height="16"
          />
        </button>

        {getPageNumbers().map((pageNum) => (
          <button
            key={pageNum}
            className={`pagination-btn page-number ${
              pageNum === currentPage ? "active" : ""
            }`}
            type="button"
            onClick={() => onPageChange(pageNum)}
          >
            {pageNum}
          </button>
        ))}

        <button
          className="pagination-btn"
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
        >
          <img
            src={`${BASE}/icons/svg-20.svg`}
            alt=""
            width="16"
            height="16"
          />
        </button>
      </div>
    </div>
  );
}
