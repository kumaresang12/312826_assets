import { useState, useEffect, useCallback } from "react";
import {
  Star,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Calendar,
  RefreshCw,
} from "lucide-react";
import { getFeedback } from "../api-client";
import type { Feedback, Pagination } from "../types";

interface FeedbackListProps {
  refreshTrigger?: number;
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours === 0) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      if (diffMinutes < 1) return "Just now";
      return `${diffMinutes} minute${diffMinutes > 1 ? "s" : ""} ago`;
    }
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  } else if (diffDays === 1) {
    return "Yesterday";
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  }

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StarDisplay({ rating }: { rating: number }) {
  return (
    <div className="feedback-rating" aria-label={`Rating: ${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={16}
          fill={star <= rating ? "currentColor" : "none"}
          className={star > rating ? "star-empty" : ""}
          strokeWidth={1.5}
        />
      ))}
    </div>
  );
}

export function FeedbackList({ refreshTrigger = 0 }: FeedbackListProps) {
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const itemsPerPage = 10;

  const loadFeedback = useCallback(async (page: number) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await getFeedback({
        page,
        limit: itemsPerPage,
        sort: "createdAt",
        order: "desc",
      });

      setFeedbackList(response.data);
      setPagination(response.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load feedback"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeedback(currentPage);
  }, [currentPage, loadFeedback, refreshTrigger]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleRefresh = () => {
    loadFeedback(currentPage);
  };

  if (isLoading && feedbackList.length === 0) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <MessageSquare className="empty-state-icon" />
        <h3 className="empty-state-title">Unable to load feedback</h3>
        <p className="empty-state-message">{error}</p>
        <button className="btn btn-primary" onClick={handleRefresh}>
          <RefreshCw size={16} />
          Try Again
        </button>
      </div>
    );
  }

  if (feedbackList.length === 0) {
    return (
      <div className="empty-state">
        <MessageSquare className="empty-state-icon" />
        <h3 className="empty-state-title">No feedback yet</h3>
        <p className="empty-state-message">
          Be the first to share your experience with our product!
        </p>
      </div>
    );
  }

  const totalPages = pagination?.totalPages || 1;

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push("...");
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push("...");
        pages.push(currentPage - 1);
        pages.push(currentPage);
        pages.push(currentPage + 1);
        pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  return (
    <div>
      <div className="feedback-list-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--spacing-4)" }}>
        <span style={{ fontSize: "var(--font-size-sm)", color: "var(--color-gray-500)" }}>
          Showing {feedbackList.length} of {pagination?.totalItems || 0} reviews
        </span>
        <button
          className="btn btn-secondary"
          onClick={handleRefresh}
          disabled={isLoading}
          style={{ padding: "var(--spacing-2) var(--spacing-3)" }}
        >
          <RefreshCw size={14} className={isLoading ? "spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="feedback-list">
        {feedbackList.map((feedback) => (
          <div key={feedback.id} className="feedback-item">
            <div className="feedback-header">
              <div className="feedback-author">
                <span className="feedback-name">{feedback.name}</span>
                <span className="feedback-email">{feedback.email}</span>
              </div>
              <StarDisplay rating={feedback.rating} />
            </div>
            <p className="feedback-comment">{feedback.comment}</p>
            <div className="feedback-date">
              <Calendar size={12} />
              {formatDate(feedback.createdAt)}
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1 || isLoading}
            aria-label="Previous page"
          >
            <ChevronLeft size={18} />
          </button>

          {getPageNumbers().map((page, index) => {
            if (page === "...") {
              return (
                <span key={`ellipsis-${index}`} className="pagination-info">
                  ...
                </span>
              );
            }

            return (
              <button
                key={page}
                className={`pagination-btn ${currentPage === page ? "active" : ""}`}
                onClick={() => handlePageChange(page as number)}
                disabled={isLoading}
                aria-label={`Page ${page}`}
                aria-current={currentPage === page ? "page" : undefined}
              >
                {page}
              </button>
            );
          })}

          <button
            className="pagination-btn"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages || isLoading}
            aria-label="Next page"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
