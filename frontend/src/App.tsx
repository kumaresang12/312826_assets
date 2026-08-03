import { useState, useEffect, useCallback } from "react";
import { Routes, Route } from "react-router-dom";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import SearchBar from "./components/SearchBar";
import WorklistTable from "./components/WorklistTable";
import Pagination from "./components/Pagination";
import { getWorklist, BASE } from "./api-client";
import type { WorklistItem, PaginationInfo } from "./types";

function WorklistPage() {
  const [items, setItems] = useState<WorklistItem[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({
    currentPage: 1,
    totalPages: 1,
    totalResults: 0,
    resultsPerPage: 10,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getWorklist({
        page,
        limit,
        search: searchQuery || undefined,
      });
      setItems(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error("Failed to fetch worklist:", error);
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchQuery]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setPage(1); // Reset to first page on search
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const handleLimitChange = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1); // Reset to first page when changing limit
  };

  const handleStatusUpdated = () => {
    fetchData();
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">
          Tasks assigned to you across all projects
        </p>
      </div>

      <SearchBar onSearch={handleSearch} />

      <WorklistTable
        items={items}
        loading={loading}
        onStatusUpdated={handleStatusUpdated}
      />

      {!loading && items.length > 0 && (
        <Pagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalResults={pagination.totalResults}
          resultsPerPage={pagination.resultsPerPage}
          onPageChange={handlePageChange}
          onLimitChange={handleLimitChange}
        />
      )}
    </div>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle">This page is under construction</p>
      </div>
      <div className="empty-state">
        <p className="empty-state-title">Coming Soon</p>
        <p className="empty-state-text">
          This feature will be available in a future release.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-layout">
      <Header />
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<WorklistPage />} />
          <Route
            path="/dashboard"
            element={<PlaceholderPage title="Dashboard" />}
          />
          <Route
            path="/marketplace"
            element={<PlaceholderPage title="Marketplace" />}
          />
          <Route
            path="/projects"
            element={<PlaceholderPage title="Projects" />}
          />
          <Route
            path="/favorites"
            element={<PlaceholderPage title="Favorites" />}
          />
        </Routes>
        <footer className="footer">
          <p className="footer-text">
            © 2026 Accenture. All rights reserved.
          </p>
        </footer>
      </main>

      <button className="fab" title="AI Chat">
        <img
          src={`${BASE}/icons/group-2061.svg`}
          alt="AI Chat"
          width="28"
          height="28"
        />
      </button>
    </div>
  );
}
