import { useState, useEffect, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Filter } from 'lucide-react';
import Sidebar from './components/Sidebar';
import WorklistTable from './components/WorklistTable';
import SearchBar from './components/SearchBar';
import FilterPanel from './components/FilterPanel';
import Toast from './components/Toast';
import {
  getWorklist,
  getFilters,
  getCurrentUser,
  executeTaskAction,
} from './api-client';
import type {
  WorklistItem,
  Pagination,
  FiltersResponse,
  UserProfile,
  ActionType,
  TaskStatus,
} from './types';

interface ToastState {
  message: string;
  type: 'success' | 'error';
}

function WorklistPage() {
  const [items, setItems] = useState<WorklistItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    current_page: 1,
    page_size: 10,
    total_items: 0,
    total_pages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<FiltersResponse | null>(null);
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<TaskStatus[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [sortBy, setSortBy] = useState('priority');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [toast, setToast] = useState<ToastState | null>(null);

  const loadWorklist = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await getWorklist({
        page: pagination.current_page,
        pageSize: pagination.page_size,
        search: searchTerm || undefined,
        clientIds: selectedClientIds.length > 0 ? selectedClientIds : undefined,
        statuses: selectedStatuses.length > 0 ? selectedStatuses : undefined,
        sortBy,
        sortOrder,
      });
      setItems(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error('Failed to load worklist:', error);
      setToast({ message: 'Failed to load worklist', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  }, [
    pagination.current_page,
    pagination.page_size,
    searchTerm,
    selectedClientIds,
    selectedStatuses,
    sortBy,
    sortOrder,
  ]);

  const loadFilters = useCallback(async () => {
    try {
      const response = await getFilters();
      setFilters(response);
    } catch (error) {
      console.error('Failed to load filters:', error);
    }
  }, []);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    loadWorklist();
  }, [loadWorklist]);

  const handlePageChange = (page: number) => {
    setPagination((prev) => ({ ...prev, current_page: page }));
  };

  const handlePageSizeChange = (pageSize: number) => {
    setPagination((prev) => ({ ...prev, page_size: pageSize, current_page: 1 }));
  };

  const handleSearch = useCallback((term: string) => {
    setSearchTerm(term);
    setPagination((prev) => ({ ...prev, current_page: 1 }));
  }, []);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const handleFilterApply = (clientIds: string[], statuses: TaskStatus[]) => {
    setSelectedClientIds(clientIds);
    setSelectedStatuses(statuses);
    setPagination((prev) => ({ ...prev, current_page: 1 }));
  };

  const handleAction = async (taskId: string, action: ActionType) => {
    try {
      const response = await executeTaskAction(taskId, { action });
      setToast({ message: response.message, type: 'success' });
      // Refresh the worklist after action
      loadWorklist();
    } catch (error) {
      console.error('Failed to execute action:', error);
      setToast({ message: 'Failed to execute action', type: 'error' });
    }
  };

  const totalFilters = selectedClientIds.length + selectedStatuses.length;

  return (
    <>
      <header className="page-header">
        <h1 className="page-title">My Worklist</h1>
        <p className="page-subtitle">Tasks assigned to you across all projects</p>
      </header>

      <div className="toolbar">
        <SearchBar value={searchTerm} onChange={handleSearch} />
        <button
          className={`filter-button ${totalFilters > 0 ? 'active' : ''}`}
          onClick={() => setIsFilterOpen(true)}
        >
          <Filter size={18} />
          <span>Filters</span>
          {totalFilters > 0 && <span className="filter-count">{totalFilters}</span>}
        </button>
      </div>

      <WorklistTable
        items={items}
        pagination={pagination}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        onAction={handleAction}
        onSort={handleSort}
        sortBy={sortBy}
        sortOrder={sortOrder}
        isLoading={isLoading}
      />

      <FilterPanel
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        selectedClientIds={selectedClientIds}
        selectedStatuses={selectedStatuses}
        onApply={handleFilterApply}
      />

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}

function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="empty-state">
      <h2 className="empty-state-title">{title}</h2>
      <p className="empty-state-message">This page is under construction.</p>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch((error) => console.error('Failed to load user:', error));
  }, []);

  return (
    <div className="app-layout">
      <Sidebar user={user} />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<WorklistPage />} />
          <Route path="/dashboard" element={<PlaceholderPage title="Dashboard" />} />
          <Route path="/marketplace" element={<PlaceholderPage title="Marketplace" />} />
          <Route path="/projects" element={<PlaceholderPage title="Projects" />} />
          <Route path="/favorites" element={<PlaceholderPage title="Favorites" />} />
          <Route path="/new-chat" element={<PlaceholderPage title="New Chat" />} />
          <Route path="/chat/:id" element={<PlaceholderPage title="Chat" />} />
          <Route path="/create-project" element={<PlaceholderPage title="Create Project" />} />
          <Route path="/archives" element={<PlaceholderPage title="Archives" />} />
        </Routes>
      </main>
    </div>
  );
}
