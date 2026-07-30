/**
 * Pagination component with page controls and results per page
 */

import { BASE } from "../api-client";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

export default function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
}: PaginationProps) {
  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  const handlePrevious = () => {
    if (page > 1) {
      onPageChange(page - 1);
    }
  };

  const handleNext = () => {
    if (page < totalPages) {
      onPageChange(page + 1);
    }
  };

  const renderPageButtons = () => {
    const buttons = [];
    for (let i = 1; i <= totalPages; i++) {
      buttons.push(
        <button
          key={i}
          className={`pagination-btn ${page === i ? "active" : ""}`}
          onClick={() => onPageChange(i)}
        >
          {i}
        </button>
      );
    }
    return buttons;
  };

  return (
    <div className="pagination-container">
      <div className="pagination-info">
        <span className="pagination-text">
          Showing {startItem}–{endItem} of {total} results
        </span>
        <div className="results-per-page">
          <span className="pagination-text">Results per page</span>
          <select
            className="results-select"
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
          >
            <option value="5">5</option>
            <option value="10">10</option>
            <option value="25">25</option>
            <option value="50">50</option>
          </select>
        </div>
      </div>

      <div className="pagination-controls">
        <button
          className="pagination-btn"
          onClick={handlePrevious}
          disabled={page === 1}
          aria-label="Previous page"
        >
          <img
            src={`${BASE}/icons/svg-19.svg`}
            alt=""
            width={16}
            height={16}
          />
        </button>
        {renderPageButtons()}
        <button
          className="pagination-btn"
          onClick={handleNext}
          disabled={page === totalPages}
          aria-label="Next page"
        >
          <img
            src={`${BASE}/icons/svg-20.svg`}
            alt=""
            width={16}
            height={16}
          />
        </button>
      </div>
    </div>
  );
}
