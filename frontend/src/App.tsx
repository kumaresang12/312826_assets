import { useState, useEffect, useCallback } from "react";
import { Routes, Route } from "react-router-dom";
import { ClipboardList, AlertCircle } from "lucide-react";
import Sidebar from "./components/Sidebar";
import WorklistHeader from "./components/WorklistHeader";
import ClientSection from "./components/ClientSection";
import FilterPanel from "./components/FilterPanel";
import Pagination from "./components/Pagination";
import { getWorklist, updateTaskStatus } from "./api-client";
import type { Client, TaskStatus, WorklistResponse } from "./types";

interface FilterState {
  clientIds: string[];
  projectIds: string[];
  stepIds: string[];
  statuses: TaskStatus[];
}

function WorklistPage() {
  const [data, setData] = useState<WorklistResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    clientIds: [],
    projectIds: [],
    stepIds: [],
    statuses: [],
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filters]);

  // Fetch worklist
  const fetchWorklist = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getWorklist({
        page: currentPage,
        pageSize: pageSize,
        search: debouncedSearch || undefined,
        clientIds: filters.clientIds.length > 0 ? filters.clientIds : undefined,
        projectIds: filters.projectIds.length > 0 ? filters.projectIds : undefined,
        stepIds: filters.stepIds.length > 0 ? filters.stepIds : undefined,
        statuses: filters.statuses.length > 0 ? filters.statuses : undefined,
      });
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load worklist");
    } finally {
      setLoading(false);
    }
  }, [currentPage, pageSize, debouncedSearch, filters]);

  useEffect(() => {
    fetchWorklist();
  }, [fetchWorklist]);

  // Handle status change
  const handleStatusChange = async (taskId: string, status: TaskStatus) => {
    try {
      await updateTaskStatus(taskId, status);
      // Optimistically update UI
      if (data) {
        const updatedClients = data.clients.map((client) => ({
          ...client,
          projects: client.projects.map((project) => ({
            ...project,
            steps: project.steps.map((step) => ({
              ...step,
              tasks: step.tasks.map((task) =>
                task.id === taskId ? { ...task, status } : task
              ),
            })),
          })),
        }));
        setData({ ...data, clients: updatedClients });
      }
    } catch (err) {
      console.error("Failed to update task status:", err);
      // Refetch on error to restore correct state
      fetchWorklist();
    }
  };

  // Handle filter apply
  const handleFilterApply = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  // Calculate active filter count
  const filterCount =
    filters.clientIds.length +
    filters.projectIds.length +
    filters.stepIds.length +
    filters.statuses.length;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </div>

      <WorklistHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterCount={filterCount}
        onFilterClick={() => setFilterPanelOpen(true)}
      />

      {error && (
        <div className="error-state">
          <span className="error-message">
            <AlertCircle size={16} />
            {error}
          </span>
          <button className="retry-btn" onClick={fetchWorklist}>
            Retry
          </button>
        </div>
      )}

      <div className="worklist-content">
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner" />
          </div>
        ) : data && data.clients.length > 0 ? (
          <>
            {data.clients.map((client: Client) => (
              <ClientSection
                key={client.id}
                client={client}
                onStatusChange={handleStatusChange}
              />
            ))}
          </>
        ) : (
          <div className="empty-state">
            <ClipboardList className="empty-state-icon" size={48} />
            <h3 className="empty-state-title">
              {debouncedSearch || filterCount > 0
                ? "No tasks match the selected filters"
                : "No tasks assigned"}
            </h3>
            <p className="empty-state-description">
              {debouncedSearch || filterCount > 0
                ? "Try adjusting your search or clearing filters to see more results."
                : "Check back later or contact your project manager."}
            </p>
            {(debouncedSearch || filterCount > 0) && (
              <div className="empty-state-action">
                <button
                  className="clear-filters-btn"
                  onClick={() => {
                    setSearchQuery("");
                    setFilters({
                      clientIds: [],
                      projectIds: [],
                      stepIds: [],
                      statuses: [],
                    });
                  }}
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        )}

        {data && data.clients.length > 0 && (
          <div className="worklist-footer">
            <span className="worklist-summary">
              {data.summary.total_tasks} task{data.summary.total_tasks !== 1 ? "s" : ""} across{" "}
              {data.summary.total_clients} client{data.summary.total_clients !== 1 ? "s" : ""}
            </span>
            <Pagination
              currentPage={currentPage}
              totalPages={data.pagination.total_pages}
              totalItems={data.pagination.total_items}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      <FilterPanel
        isOpen={filterPanelOpen}
        onClose={() => setFilterPanelOpen(false)}
        filters={filters}
        onApply={handleFilterApply}
      />
    </>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="page-header">
      <h1 className="page-title">{title}</h1>
      <p className="page-subtitle">This page is coming soon.</p>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <div className="page-content">
          <Routes>
            <Route path="/" element={<WorklistPage />} />
            <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
            <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
            <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
            <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
            <Route path="/archives" element={<PlaceholderPage title="Archives" />} />
          </Routes>
        </div>
        <footer className="app-footer">
          <div className="footer-content">
            © 2026 Accenture. All rights reserved.
          </div>
        </footer>
      </main>
    </div>
  );
}
