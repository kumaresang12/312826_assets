import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationInfo } from "../types";

interface PaginationProps {
  pagination: PaginationInfo;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function Pagination({
  pagination,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const { current_page, page_size, total_items, total_pages } = pagination;

  const startItem = total_items === 0 ? 0 : (current_page - 1) * page_size + 1;
  const endItem = Math.min(current_page * page_size, total_items);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (total_pages <= maxVisible) {
      for (let i = 1; i <= total_pages; i++) {
        pages.push(i);
      }
    } else {
      if (current_page <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(total_pages);
      } else if (current_page >= total_pages - 2) {
        pages.push(1);
        pages.push("...");
        for (let i = total_pages - 3; i <= total_pages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push("...");
        pages.push(current_page - 1);
        pages.push(current_page);
        pages.push(current_page + 1);
        pages.push("...");
        pages.push(total_pages);
      }
    }

    return pages;
  };

  if (total_items === 0) {
    return null;
  }

  return (
    <div className="pagination-container">
      <div className="pagination-info">
        Showing {startItem}–{endItem} of {total_items} results
      </div>

      <div className="pagination-controls">
        <div className="pagination-page-size">
          <label htmlFor="page-size">Results per page</label>
          <select
            id="page-size"
            value={page_size}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>

        <div className="pagination-pages">
          <button
            className="pagination-btn"
            onClick={() => onPageChange(current_page - 1)}
            disabled={current_page === 1}
            aria-label="Previous page"
          >
            <ChevronLeft className="icon" size={16} />
          </button>

          {getPageNumbers().map((page, index) =>
            typeof page === "number" ? (
              <button
                key={index}
                className={`pagination-btn ${page === current_page ? "active" : ""}`}
                onClick={() => onPageChange(page)}
                aria-label={`Page ${page}`}
                aria-current={page === current_page ? "page" : undefined}
              >
                {page}
              </button>
            ) : (
              <span key={index} className="pagination-btn" style={{ cursor: "default" }}>
                {page}
              </span>
            )
          )}

          <button
            className="pagination-btn"
            onClick={() => onPageChange(current_page + 1)}
            disabled={current_page === total_pages}
            aria-label="Next page"
          >
            <ChevronRight className="icon" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
