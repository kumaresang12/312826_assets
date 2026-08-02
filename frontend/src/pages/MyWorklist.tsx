import { useState, useEffect } from "react";
import { getWorklist, updateTaskStatus } from "../api-client";
import type { WorklistTask, TaskStatus } from "../types";
import SearchInput from "../components/SearchInput";
import Pagination from "../components/Pagination";

export default function MyWorklist() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);

  const clients = ["NovaTech", "Quantum Ltd", "Arcadia Group", "Helios Inc", "FuturaCorp", "Enigma Co", "Zenith"];

  useEffect(() => {
    const fetchTasks = async () => {
      setLoading(true);
      try {
        const data = await getWorklist({
          page: currentPage,
          page_size: pageSize,
          search: search || undefined,
          client: selectedClients.length > 0 ? selectedClients.join(",") : undefined,
        });
        setTasks(data.items);
        setTotalCount(data.total);
      } catch (error) {
        console.error("Failed to fetch worklist:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [currentPage, pageSize, search, selectedClients]);

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    try {
      await updateTaskStatus(taskId, newStatus);
      // Update local state
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
      );
    } catch (error) {
      console.error("Failed to update task status:", error);
    }
  };

  const toggleClient = (client: string) => {
    setSelectedClients((prev) =>
      prev.includes(client)
        ? prev.filter((c) => c !== client)
        : [...prev, client]
    );
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  const getStatusClass = (status: TaskStatus): string => {
    switch (status) {
      case "Completed":
        return "badge-completed";
      case "Mark as Completed":
        return "badge-mark-complete";
      case "Input Required":
        return "badge-input-required";
      case "In Progress":
        return "badge-in-progress-task";
      case "Pending":
        return "badge-pending";
      default:
        return "";
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalCount);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div className="app-header">
        <div>
          <h1 className="header-title">My Worklist</h1>
          <p style={{ fontSize: "12px", color: "var(--color-gray-400)", marginTop: "4px" }}>
            View and manage your assigned tasks across projects
          </p>
        </div>
        <div className="header-actions">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="🔍 Search by client, project, or step…"
          />
          <div style={{ position: "relative" }}>
            <button
              className="btn btn-secondary btn-lg"
              onClick={() => setFilterOpen(!filterOpen)}
            >
              ☰ Filters
              {selectedClients.length > 0 && (
                <span style={{
                  marginLeft: "8px",
                  padding: "2px 6px",
                  background: "var(--color-primary)",
                  color: "white",
                  borderRadius: "10px",
                  fontSize: "10px",
                }}>
                  {selectedClients.length}
                </span>
              )}
            </button>

            {/* Filter Panel */}
            {filterOpen && (
              <div className="filter-panel">
                <div className="filter-panel-header">
                  <span className="filter-panel-title">Filters</span>
                  <button
                    className="filter-panel-clear"
                    onClick={() => setSelectedClients([])}
                  >
                    Clear all
                  </button>
                </div>

                <div className="filter-section">
                  <div className="filter-section-title">Client</div>
                  <label className="filter-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedClients.length === 0}
                      onChange={() => setSelectedClients([])}
                    />
                    <span>All</span>
                  </label>
                  {clients.map((client) => (
                    <label key={client} className="filter-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedClients.includes(client)}
                        onChange={() => toggleClient(client)}
                      />
                      <span>{client}</span>
                    </label>
                  ))}
                </div>

                <div className="filter-panel-actions">
                  <button
                    className="btn btn-primary btn-lg"
                    onClick={() => setFilterOpen(false)}
                    style={{ width: "100%" }}
                  >
                    Apply{selectedClients.length > 0 ? `(${selectedClients.length})` : ""}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="app-content" style={{ overflowY: "auto" }}>
        <div className="card" style={{ marginBottom: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th>CLIENT</th>
                <th>PROJECT</th>
                <th>STEP</th>
                <th>TASK</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "var(--color-gray-400)", padding: "40px" }}>
                    Loading...
                  </td>
                </tr>
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "var(--color-gray-400)", padding: "40px" }}>
                    No tasks found
                  </td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id}>
                    <td>{task.client}</td>
                    <td>{task.project}</td>
                    <td>{task.step}</td>
                    <td>{task.task_name}</td>
                    <td>
                      {task.status === "Mark as Completed" ? (
                        <button
                          className={`badge ${getStatusClass(task.status)}`}
                          onClick={() => handleStatusChange(task.id, "Completed")}
                          style={{ cursor: "pointer" }}
                        >
                          ✓ Mark as Completed
                        </button>
                      ) : (
                        <span className={`badge ${getStatusClass(task.status)}`}>
                          {task.status === "Completed" && "✓ "}
                          {task.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Footer */}
      <div className="pagination-footer">
        <div className="pagination-info">
          Showing {start}–{end} of {totalCount} results
        </div>
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
        <div className="pagination-size">
          <span>Results per page:</span>
          <select
            value={pageSize}
            onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            style={{
              marginLeft: "8px",
              padding: "4px 8px",
              border: "1px solid var(--color-gray-200)",
              borderRadius: "4px",
              fontSize: "12px",
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>
    </div>
  );
}
