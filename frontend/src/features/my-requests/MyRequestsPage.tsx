import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Plus, Clock, ChevronRight } from "lucide-react";
import { requestsApi } from "../../api-client";
import { useToast } from "../../context/ToastContext";
import { RequestOut, RequestStatus } from "../../types";
import { StatusBadge, PriorityBadge, SLABadge, EmptyState, SkeletonCard } from "../../components/shared";
import "./MyRequestsPage.css";

const STATUS_FILTERS: (RequestStatus | "All")[] = ["All", "Open", "In Progress", "Pending", "Resolved", "Closed"];

export function MyRequestsPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [requests, setRequests] = useState<RequestOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<RequestStatus | "All">("All");

  useEffect(() => {
    loadRequests();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const response = await requestsApi.list({ myOnly: true, pageSize: 100 });
      setRequests(response.items);
    } catch {
      addToast("error", "Failed to load your requests");
    } finally {
      setLoading(false);
    }
  };

  const filteredRequests = activeFilter === "All"
    ? requests
    : requests.filter((r) => r.status === activeFilter);

  const statusCounts = STATUS_FILTERS.reduce((acc, status) => {
    if (status === "All") {
      acc[status] = requests.length;
    } else {
      acc[status] = requests.filter((r) => r.status === status).length;
    }
    return acc;
  }, {} as Record<string, number>);

  if (loading) {
    return (
      <div className="my-requests-page">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Requests</h1>
            <p className="page-subtitle">Track your service requests</p>
          </div>
        </div>
        <div className="requests-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="my-requests-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Requests</h1>
          <p className="page-subtitle">
            {requests.length} total request{requests.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Link to="/requests/new" className="btn btn-primary">
          <Plus size={18} />
          New Request
        </Link>
      </div>

      {/* Status Filter Chips */}
      <div className="status-filters">
        {STATUS_FILTERS.map((status) => (
          <button
            key={status}
            className={`status-filter-chip ${activeFilter === status ? "active" : ""}`}
            onClick={() => setActiveFilter(status)}
          >
            {status}
            <span className="filter-count">{statusCounts[status]}</span>
          </button>
        ))}
      </div>

      {/* Request Cards */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          title={activeFilter === "All" ? "No requests yet" : `No ${activeFilter.toLowerCase()} requests`}
          description={
            activeFilter === "All"
              ? "Create your first service request to get help from our team"
              : "No requests match this filter"
          }
          action={
            activeFilter === "All" ? (
              <Link to="/requests/new" className="btn btn-primary">
                <Plus size={18} />
                Submit New Request
              </Link>
            ) : (
              <button
                className="btn btn-secondary"
                onClick={() => setActiveFilter("All")}
              >
                View All Requests
              </button>
            )
          }
        />
      ) : (
        <div className="requests-grid">
          {filteredRequests.map((request) => (
            <RequestCard key={request.id} request={request} onClick={() => navigate(`/requests/${request.id}`)} />
          ))}
        </div>
      )}
    </div>
  );
}

interface RequestCardProps {
  request: RequestOut;
  onClick: () => void;
}

function RequestCard({ request, onClick }: RequestCardProps) {
  const progress = getStatusProgress(request.status);

  return (
    <div className="request-card card" onClick={onClick}>
      <div className="request-card-header">
        <span className="ticket-number">{request.ticketNumber}</span>
        <SLABadge status={request.slaStatus} />
      </div>

      <h3 className="request-card-title">{request.title}</h3>

      <div className="request-card-badges">
        <StatusBadge status={request.status} />
        <PriorityBadge priority={request.priority} />
      </div>

      <div className="request-card-meta">
        <span className="meta-item">
          <Clock size={14} />
          {formatDate(request.createdAt)}
        </span>
        <span className="meta-item">
          {request.commentCount} comment{request.commentCount !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="progress-bar-container">
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>

      <div className="request-card-footer">
        <span className="category-label">{request.categoryName}</span>
        <ChevronRight size={18} className="chevron-icon" />
      </div>
    </div>
  );
}

function getStatusProgress(status: RequestStatus): number {
  switch (status) {
    case "Open":
      return 10;
    case "In Progress":
      return 40;
    case "Pending":
      return 60;
    case "Resolved":
      return 90;
    case "Closed":
      return 100;
    default:
      return 0;
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}
