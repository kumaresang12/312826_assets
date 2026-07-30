import { BASE } from "../api-client";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalResults: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  showResultsText?: boolean;
  label?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  totalResults,
  pageSize,
  onPageChange,
  onPageSizeChange,
  showResultsText = true,
  label = "Results per page",
}: PaginationProps) {
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalResults);

  const handlePrev = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <div className="worklist-footer">
      <div className="worklist-summary">
        {showResultsText && (
          <span className="worklist-summary-text">
            Showing {start}–{end} of {totalResults} results
          </span>
        )}
        <div className="page-size-selector">
          <span>{label}</span>
          <div className="page-size-select">
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <img
              src={`${BASE}/icons/image.svg`}
              alt=""
              width="12"
              height="12"
            />
          </div>
        </div>
      </div>
      <div className="pagination">
        <button
          className="pagination-btn"
          onClick={handlePrev}
          disabled={currentPage === 1}
        >
          <img
            src={`${BASE}/icons/svg-77.svg`}
            alt="Previous"
            width="16"
            height="16"
          />
        </button>
        {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
          const page = i + 1;
          return (
            <button
              key={page}
              className={`pagination-btn ${currentPage === page ? "active" : ""}`}
              onClick={() => onPageChange(page)}
            >
              {page}
            </button>
          );
        })}
        <button
          className="pagination-btn"
          onClick={handleNext}
          disabled={currentPage === totalPages}
        >
          <img
            src={`${BASE}/icons/svg-78.svg`}
            alt="Next"
            width="16"
            height="16"
          />
        </button>
      </div>
    </div>
  );
}
