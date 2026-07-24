import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

export interface PaginationProps {
  page: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, pageSize = 20, total, totalPages, onPageChange }: PaginationProps) {
  const calculatedTotalPages = totalPages ?? (total ? Math.ceil(total / pageSize) : 1);
  const startItem = total ? (page - 1) * pageSize + 1 : 0;
  const endItem = total ? Math.min(page * pageSize, total) : 0;

  if (!total && !totalPages) return null;

  return (
    <div className="pagination">
      {total !== undefined && (
        <span className="pagination-info">
          Showing {startItem} to {endItem} of {total} results
        </span>
      )}
      <div className="pagination-controls">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
        >
          <ChevronLeft size={16} />
        </Button>
        <span className="pagination-page">
          Page {page} of {calculatedTotalPages}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page === calculatedTotalPages}
        >
          <ChevronRight size={16} />
        </Button>
      </div>
    </div>
  );
}
