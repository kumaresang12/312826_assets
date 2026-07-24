import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, Filter, X, Plus, ChevronUp, ChevronDown } from "lucide-react";
import { requestsApi, categoriesApi, usersApi } from "../../api-client";
import { useDebounce } from "../../hooks";
import { useToast } from "../../context/ToastContext";
import { RequestOut, CategoryOut, UserPublic, RequestStatus, Priority } from "../../types";
import { StatusBadge, PriorityBadge, SLABadge, PaginationControls, SkeletonLoader, EmptyState } from "../../components/shared";
import "./AllRequestsPage.css";

const STATUSES: RequestStatus[] = ["Open", "In Progress", "Pending", "Resolved", "Closed"];
const PRIORITIES: Priority[] = ["Low", "Medium", "High", "Critical"];

export function AllRequestsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToast } = useToast();

  // State
  const [requests, setRequests] = useState<RequestOut[]>([]);
  const [categories, setCategories] = useState<CategoryOut[]>([]);
  const [agents, setAgents] = useState<UserPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // URL-synced filter state
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";
  const priority = searchParams.get("priority") || "";
  const categoryId = searchParams.get("categoryId") || "";
  const assigneeId = searchParams.get("assigneeId") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const pageSize = parseInt(searchParams.get("pageSize") || "20", 10);
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = (searchParams.get("sortOrder") || "desc") as "asc" | "desc";

  const [searchInput, setSearchInput] = useState(search);
  const debouncedSearch = useDebounce(searchInput, 300);

  // Load categories and agents on mount
  useEffect(() => {
    Promise.all([
      categoriesApi.list(),
      usersApi.listAgents(),
    ]).then(([cats, agts]) => {
      setCategories(cats);
      setAgents(agts);
    }).catch(() => {
      addToast("error", "Failed to load filter options");
    });
  }, [addToast]);

  // Sync debounced search to URL
  useEffect(() => {
    if (debouncedSearch !== search) {
      updateParams({ search: debouncedSearch || undefined, page: "1" });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  // Load requests when filters change
  useEffect(() => {
    loadRequests();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status, priority, categoryId, assigneeId, page, pageSize, sortBy, sortOrder]);

  const loadRequests = async () => {
    setLoading(true);
    try {
      const response = await requestsApi.list({
        search: search || undefined,
        status: status || undefined,
        priority: priority || undefined,
        categoryId: categoryId || undefined,
        assigneeId: assigneeId || undefined,
        page,
        pageSize,
        sortBy,
        sortOrder,
      });
      setRequests(response.items);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch {
      addToast("error", "Failed to load requests");
    } finally {
      setLoading(false);
    }
  };

  const updateParams = useCallback((updates: Record<string, string | undefined>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === "") {
        newParams.delete(key);
      } else {
        newParams.set(key, value);
      }
    });
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      updateParams({ sortOrder: sortOrder === "asc" ? "desc" : "asc" });
    } else {
      updateParams({ sortBy: column, sortOrder: "desc" });
    }
  };

  const clearFilters = () => {
    setSearchInput("");
    setSearchParams(new URLSearchParams());
  };

  const hasFilters = search || status || priority || categoryId || assigneeId;

  const SortIcon = ({ column }: { column: string }) => {
    if (sortBy !== column) return null;
    return sortOrder === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
  };

  return (
    <div className="all-requests-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">All Requests</h1>
          <p className="page-subtitle">{total} total requests</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate("/requests/new")}>
          <Plus size={18} />
          New Request
        </button>
      </div>

      {/* Filters */}
      <div className="filters-card card">
        <div className="filters-row">
          <div className="search-input">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search by title or ticket number..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <select
            value={status}
            onChange={(e) => updateParams({ status: e.target.value || undefined, page: "1" })}
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => updateParams({ priority: e.target.value || undefined, page: "1" })}
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            value={categoryId}
            onChange={(e) => updateParams({ categoryId: e.target.value || undefined, page: "1" })}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={assigneeId}
            onChange={(e) => updateParams({ assigneeId: e.target.value || undefined, page: "1" })}
          >
            <option value="">All Assignees</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>

          {hasFilters && (
            <button className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <X size={16} />
              Clear
            </button>
          )}
        </div>

        {/* Active Filters */}
        {hasFilters && (
          <div className="active-filters">
            <Filter size={14} />
            {search && (
              <span className="chip">
                Search: {search}
                <button className="chip-remove" onClick={() => { setSearchInput(""); updateParams({ search: undefined, page: "1" }); }}>
                  <X size={12} />
                </button>
              </span>
            )}
            {status && (
              <span className="chip">
                Status: {status}
                <button className="chip-remove" onClick={() => updateParams({ status: undefined, page: "1" })}>
                  <X size={12} />
                </button>
              </span>
            )}
            {priority && (
              <span className="chip">
                Priority: {priority}
                <button className="chip-remove" onClick={() => updateParams({ priority: undefined, page: "1" })}>
                  <X size={12} />
                </button>
              </span>
            )}
            {categoryId && (
              <span className="chip">
                Category: {categories.find((c) => c.id === categoryId)?.name}
                <button className="chip-remove" onClick={() => updateParams({ categoryId: undefined, page: "1" })}>
                  <X size={12} />
                </button>
              </span>
            )}
            {assigneeId && (
              <span className="chip">
                Assignee: {agents.find((a) => a.id === assigneeId)?.name}
                <button className="chip-remove" onClick={() => updateParams({ assigneeId: undefined, page: "1" })}>
                  <X size={12} />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="card-body">
            <SkeletonLoader rows={10} />
          </div>
        ) : requests.length === 0 ? (
          <EmptyState
            title="No requests found"
            description={hasFilters ? "Try adjusting your filters" : "No requests have been created yet"}
            action={
              hasFilters ? (
                <button className="btn btn-secondary" onClick={clearFilters}>
                  Clear Filters
                </button>
              ) : (
                <button className="btn btn-primary" onClick={() => navigate("/requests/new")}>
                  <Plus size={18} />
                  Create Request
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="table-container">
              <table className="table table-sortable">
                <thead>
                  <tr>
                    <th onClick={() => handleSort("ticketNumber")}>
                      Ticket <SortIcon column="ticketNumber" />
                    </th>
                    <th onClick={() => handleSort("title")}>
                      Title <SortIcon column="title" />
                    </th>
                    <th>Category</th>
                    <th onClick={() => handleSort("status")}>
                      Status <SortIcon column="status" />
                    </th>
                    <th onClick={() => handleSort("priority")}>
                      Priority <SortIcon column="priority" />
                    </th>
                    <th>SLA</th>
                    <th>Assignee</th>
                    <th onClick={() => handleSort("createdAt")}>
                      Created <SortIcon column="createdAt" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr
                      key={request.id}
                      onClick={() => navigate(`/requests/${request.id}`)}
                      className="clickable-row"
                    >
                      <td className="ticket-number">{request.ticketNumber}</td>
                      <td className="title-cell">
                        <span className="truncate">{request.title}</span>
                      </td>
                      <td className="category-cell">{request.categoryName}</td>
                      <td>
                        <StatusBadge status={request.status} />
                      </td>
                      <td>
                        <PriorityBadge priority={request.priority} />
                      </td>
                      <td>
                        <SLABadge status={request.slaStatus} breachAt={request.slaBreachAt} />
                      </td>
                      <td className="assignee-cell">
                        {request.assigneeName || <span className="unassigned">Unassigned</span>}
                      </td>
                      <td className="date-cell">
                        {formatDate(request.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              page={page}
              pageSize={pageSize}
              totalPages={totalPages}
              total={total}
              onPageChange={(p) => updateParams({ page: String(p) })}
              onPageSizeChange={(size) => updateParams({ pageSize: String(size), page: "1" })}
            />
          </>
        )}
      </div>
    </div>
  );
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
