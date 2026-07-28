import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Pencil, Trash2, Package } from "lucide-react";
import { listItems, deleteItem, type ListItemsParams } from "../api-client";
import type { Item, ItemStatus } from "../types";
import ItemModal from "./ItemModal";

interface DashboardProps {
  onShowToast: (message: string, type: "success" | "error") => void;
}

export default function Dashboard({ onShowToast }: DashboardProps) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ItemStatus | "">("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const limit = 10;

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params: ListItemsParams = {
        page,
        limit,
      };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;

      const response = await listItems(params);
      setItems(response.data);
      setTotalPages(response.meta.total_pages);
      setTotal(response.meta.total);
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : "Failed to load items", "error");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, onShowToast]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, statusFilter]);

  const handleCreateClick = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const handleEditClick = (item: Item) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  const handleDeleteClick = async (id: string) => {
    try {
      await deleteItem(id);
      onShowToast("Item deleted successfully", "success");
      setDeleteConfirmId(null);
      fetchItems();
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : "Failed to delete item", "error");
    }
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setEditingItem(null);
  };

  const handleItemSaved = () => {
    handleModalClose();
    fetchItems();
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getStatusClass = (status: ItemStatus) => {
    return `status-badge ${status}`;
  };

  return (
    <div>
      <div className="dashboard-header">
        <h1>My Items</h1>
        <button className="btn btn-primary" onClick={handleCreateClick}>
          <Plus size={18} />
          Add Item
        </button>
      </div>

      <div className="dashboard-filters">
        <div className="search-input-wrapper">
          <Search className="search-icon" />
          <input
            type="text"
            className="form-input"
            placeholder="Search items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-select filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as ItemStatus | "")}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-container">
            <div className="spinner" />
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <Package className="empty-state-icon" />
            <h3>No items found</h3>
            <p>
              {search || statusFilter
                ? "Try adjusting your filters"
                : "Create your first item to get started"}
            </p>
            {!search && !statusFilter && (
              <button className="btn btn-primary" onClick={handleCreateClick}>
                <Plus size={18} />
                Create your first item
              </button>
            )}
          </div>
        ) : (
          <>
            <table className="items-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="item-title">{item.title}</td>
                    <td className="item-description">
                      {item.description || <span style={{ color: "var(--color-gray-400)" }}>—</span>}
                    </td>
                    <td>
                      <span className={getStatusClass(item.status)}>
                        {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                      </span>
                    </td>
                    <td className="item-date">{formatDate(item.created_at)}</td>
                    <td className="item-actions">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleEditClick(item)}
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      {deleteConfirmId === item.id ? (
                        <>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteClick(item.id)}
                          >
                            Confirm
                          </button>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => setDeleteConfirmId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setDeleteConfirmId(item.id)}
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="pagination" style={{ padding: "var(--space-4) var(--space-6)" }}>
              <span className="pagination-info">
                Showing {Math.min((page - 1) * limit + 1, total)} to {Math.min(page * limit, total)} of {total} items
              </span>
              <div className="pagination-buttons">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </button>
                <span style={{ padding: "var(--space-2) var(--space-4)", fontSize: "var(--font-size-sm)", color: "var(--color-gray-600)" }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {modalOpen && (
        <ItemModal
          item={editingItem}
          onClose={handleModalClose}
          onSaved={handleItemSaved}
          onShowToast={onShowToast}
        />
      )}
    </div>
  );
}
