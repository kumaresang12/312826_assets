import { useState, useEffect, useCallback } from "react";
import { Star, ChevronLeft, ChevronRight, Trash2, Inbox } from "lucide-react";
import { getFeedbackList, deleteFeedback } from "../api-client";
import type { Feedback, FeedbackFilters, PaginationInfo } from "../types";

interface FeedbackListProps {
  filters: {
    startDate: string;
    endDate: string;
    ratings: number[];
  };
  refreshTrigger?: number;
}

export default function FeedbackList({ filters, refreshTrigger = 0 }: FeedbackListProps) {
  const [feedbackData, setFeedbackData] = useState<Feedback[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const loadFeedback = useCallback(async () => {
    setIsLoading(true);
    try {
      const apiFilters: FeedbackFilters = {
        page: currentPage,
        limit: pageSize,
      };

      if (filters.startDate) {
        apiFilters.startDate = new Date(filters.startDate).toISOString();
      }
      if (filters.endDate) {
        apiFilters.endDate = new Date(filters.endDate).toISOString();
      }
      if (filters.ratings.length > 0) {
        apiFilters.rating = filters.ratings;
      }

      const response = await getFeedbackList(apiFilters);
      setFeedbackData(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to load feedback:", error);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, filters, refreshTrigger]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters.startDate, filters.endDate, filters.ratings]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this feedback?")) return;

    try {
      await deleteFeedback(id);
      loadFeedback();
    } catch (error) {
      console.error("Failed to delete feedback:", error);
    }
  };

  const toggleRow = (id: string) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderStars = (rating: number) => {
    return (
      <div className="star-display">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`star-icon ${star <= rating ? "filled" : "empty"}`}
            fill={star <= rating ? "currentColor" : "none"}
          />
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Feedback Entries</h3>
        </div>
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      </div>
    );
  }

  if (feedbackData.length === 0) {
    return (
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Feedback Entries</h3>
        </div>
        <div className="empty-state">
          <Inbox className="empty-state-icon" />
          <h4 className="empty-state-title">No feedback yet</h4>
          <p className="empty-state-description">
            No feedback entries match your current filters. Try adjusting the date range or rating filters.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3 className="card-title">Feedback Entries</h3>
      </div>
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Rating</th>
              <th>Comment</th>
              <th>Date</th>
              <th style={{ width: 60 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {feedbackData.map((feedback) => (
              <tr key={feedback.id} onClick={() => toggleRow(feedback.id)}>
                <td>{renderStars(feedback.rating)}</td>
                <td
                  className={expandedRow === feedback.id ? "comment-expanded" : "comment-cell"}
                >
                  {feedback.comment || <span style={{ color: "var(--color-gray-400)" }}>No comment</span>}
                </td>
                <td className="timestamp">{formatDate(feedback.createdAt)}</td>
                <td>
                  <button
                    className="btn btn-icon btn-secondary"
                    onClick={(e) => handleDelete(feedback.id, e)}
                    title="Delete feedback"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && (
        <div className="pagination">
          <div className="pagination-info">
            Showing {(pagination.currentPage - 1) * pagination.itemsPerPage + 1} to{" "}
            {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} of{" "}
            {pagination.totalItems} entries
          </div>
          <div className="pagination-controls">
            <select
              className="page-size-select"
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
            >
              <option value={10}>10 per page</option>
              <option value={25}>25 per page</option>
              <option value={50}>50 per page</option>
            </select>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => setCurrentPage((p) => p - 1)}
              disabled={currentPage <= 1}
            >
              <ChevronLeft size={16} />
            </button>
            <span style={{ padding: "0 var(--spacing-2)", fontSize: "var(--font-size-sm)" }}>
              Page {pagination.currentPage} of {pagination.totalPages}
            </span>
            <button
              className="btn btn-sm btn-secondary"
              onClick={() => setCurrentPage((p) => p + 1)}
              disabled={currentPage >= pagination.totalPages}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
