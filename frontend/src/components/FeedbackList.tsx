import { useState, useEffect, useCallback } from "react";
import {
  Star,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  LogOut,
  AlertCircle,
  RefreshCw,
  Inbox,
} from "lucide-react";
import { getFeedbackList, type FeedbackListParams } from "../api-client";
import type { Feedback, FeedbackCategory, PaginationInfo } from "../types";
import { CATEGORY_LABELS, TAG_LABELS } from "../types";

interface FeedbackListProps {
  token: string;
  onLogout: () => void;
}

const ITEMS_PER_PAGE = 10;

export default function FeedbackList({ token, onLogout }: FeedbackListProps) {
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [minRating, setMinRating] = useState<string>("");
  const [maxRating, setMaxRating] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const fetchFeedback = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const params: FeedbackListParams = {
      page: currentPage,
      limit: ITEMS_PER_PAGE,
    };

    if (categoryFilter) params.category = categoryFilter;
    if (minRating) params.minRating = parseInt(minRating);
    if (maxRating) params.maxRating = parseInt(maxRating);

    try {
      const response = await getFeedbackList(token, params);
      setFeedback(response.data.feedback);
      setPagination(response.data.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load feedback"
      );
    } finally {
      setIsLoading(false);
    }
  }, [token, currentPage, categoryFilter, minRating, maxRating]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const handleClearFilters = () => {
    setCategoryFilter("");
    setMinRating("");
    setMaxRating("");
    setCurrentPage(1);
  };

  const hasActiveFilters = categoryFilter || minRating || maxRating;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) + " at " + date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const renderStars = (rating: number) => {
    return (
      <div className="stars-display">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={18}
            className={star <= rating ? "star-filled-icon" : "star-empty-icon"}
            fill={star <= rating ? "currentColor" : "none"}
          />
        ))}
        <span className="rating-number">({rating}/5)</span>
      </div>
    );
  };

  return (
    <div className="feedback-list-container">
      <div className="list-header">
        <h1 className="list-title">Feedback List</h1>
        <button className="logout-button" onClick={onLogout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <button
          className="filters-toggle"
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter size={18} />
          <span>Filters</span>
          {hasActiveFilters && <span className="filter-badge">Active</span>}
        </button>

        {showFilters && (
          <div className="filters-panel">
            <div className="filters-grid">
              <div className="filter-group">
                <label className="filter-label">Category</label>
                <select
                  className="filter-select"
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">All Categories</option>
                  <option value="customer_feedback">Customer Feedback</option>
                  <option value="employee_satisfaction">
                    Employee Satisfaction
                  </option>
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label">Min Rating</label>
                <select
                  className="filter-select"
                  value={minRating}
                  onChange={(e) => {
                    setMinRating(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">Any</option>
                  {[1, 2, 3, 4, 5].map((r) => (
                    <option key={r} value={r}>
                      {r} Star{r > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-group">
                <label className="filter-label">Max Rating</label>
                <select
                  className="filter-select"
                  value={maxRating}
                  onChange={(e) => {
                    setMaxRating(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="">Any</option>
                  {[1, 2, 3, 4, 5].map((r) => (
                    <option key={r} value={r}>
                      {r} Star{r > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {hasActiveFilters && (
              <button className="clear-filters-button" onClick={handleClearFilters}>
                <X size={16} />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="alert alert-error list-error">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button className="retry-button" onClick={fetchFeedback}>
            <RefreshCw size={16} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="loading-state">
          <RefreshCw className="loading-spinner" size={24} />
          <span>Loading feedback...</span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && feedback.length === 0 && (
        <div className="empty-state">
          <Inbox size={48} />
          <h3>No feedback entries yet</h3>
          <p>
            {hasActiveFilters
              ? "Try adjusting your filters to see more results."
              : "Feedback submissions will appear here."}
          </p>
        </div>
      )}

      {/* Feedback Items */}
      {!isLoading && !error && feedback.length > 0 && (
        <>
          <div className="feedback-items">
            {feedback.map((item) => (
              <div key={item.id} className="feedback-card">
                <div className="feedback-header">
                  {renderStars(item.rating)}
                  <span className="feedback-date">{formatDate(item.createdAt)}</span>
                </div>

                <div className="feedback-badges">
                  <span className="category-badge">
                    {CATEGORY_LABELS[item.category as FeedbackCategory]}
                  </span>
                  {item.tags.map((tag) => (
                    <span key={tag} className="tag-badge">
                      {TAG_LABELS[tag as keyof typeof TAG_LABELS]}
                    </span>
                  ))}
                </div>

                <p className="feedback-comment">{item.comment}</p>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft size={18} />
                <span>Previous</span>
              </button>

              <span className="pagination-info">
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>

              <button
                className="pagination-button"
                onClick={() =>
                  setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                disabled={currentPage === pagination.totalPages}
              >
                <span>Next</span>
                <ChevronRight size={18} />
              </button>
            </div>
          )}

          {pagination && (
            <div className="results-info">
              Showing {feedback.length} of {pagination.totalItems} entries
            </div>
          )}
        </>
      )}
    </div>
  );
}
