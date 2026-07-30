/**
 * My Worklist page - main dashboard view
 */

import { useCallback, useEffect, useState } from "react";
import { getWorklist } from "../api-client";
import Footer from "../components/Footer";
import Pagination from "../components/Pagination";
import SearchBar from "../components/SearchBar";
import WorklistTable from "../components/WorklistTable";
import type { WorklistTask } from "../types";

export default function WorklistPage() {
  const [tasks, setTasks] = useState<WorklistTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getWorklist({
        page,
        limit,
        search: searchQuery || undefined,
      });
      setTasks(response.items);
      setTotal(response.total);
      setTotalPages(response.total_pages);
    } catch (error) {
      console.error("Failed to fetch worklist:", error);
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchQuery]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    setPage(1); // Reset to first page on search
  }, []);

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1); // Reset to first page on limit change
  };

  return (
    <div className="main-content">
      <div className="main-inner">
        <div className="page-header">
          <h1 className="page-title">My Worklist</h1>
          <p className="page-subtitle">Tasks assigned to you across all projects</p>
        </div>

        <SearchBar onSearch={handleSearch} />

        {loading ? (
          <div className="loading">
            <div className="loading-spinner" />
          </div>
        ) : (
          <>
            <WorklistTable tasks={tasks} onTaskUpdate={fetchTasks} />
            {total > 0 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                total={total}
                limit={limit}
                onPageChange={handlePageChange}
                onLimitChange={handleLimitChange}
              />
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  );
}
