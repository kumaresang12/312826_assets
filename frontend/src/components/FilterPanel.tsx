import { useEffect, useState } from "react";
import { X, Check } from "lucide-react";
import { getFilterOptions } from "../api-client";
import type { Client } from "../types";

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedClientIds: string[];
  onApply: (clientIds: string[]) => void;
}

export function FilterPanel({
  isOpen,
  onClose,
  selectedClientIds,
  onApply,
}: FilterPanelProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [localSelectedIds, setLocalSelectedIds] = useState<string[]>(selectedClientIds);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFilters() {
      try {
        setLoading(true);
        const data = await getFilterOptions();
        setClients(data.clients);
      } catch (error) {
        console.error("Failed to load filter options:", error);
      } finally {
        setLoading(false);
      }
    }
    loadFilters();
  }, []);

  useEffect(() => {
    setLocalSelectedIds(selectedClientIds);
  }, [selectedClientIds, isOpen]);

  const handleToggleClient = (clientId: string) => {
    setLocalSelectedIds((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId]
    );
  };

  const handleSelectAll = () => {
    setLocalSelectedIds([]);
  };

  const handleApply = () => {
    onApply(localSelectedIds);
    onClose();
  };

  const handleClearAll = () => {
    setLocalSelectedIds([]);
  };

  const filterCount = localSelectedIds.length;

  return (
    <>
      <div
        className={`filter-panel-overlay ${isOpen ? "open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`filter-panel ${isOpen ? "open" : ""}`}
        role="dialog"
        aria-label="Filters"
        aria-hidden={!isOpen}
      >
        <header className="filter-panel-header">
          <h2 className="filter-panel-title">Filters</h2>
          <button
            className="filter-panel-close"
            onClick={onClose}
            aria-label="Close filters"
          >
            <X size={20} />
          </button>
        </header>

        <div className="filter-panel-content">
          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner" />
            </div>
          ) : (
            <div className="filter-section">
              <h3 className="filter-section-title">Client</h3>

              <div
                className={`filter-option ${localSelectedIds.length === 0 ? "selected" : ""}`}
                onClick={handleSelectAll}
                role="checkbox"
                aria-checked={localSelectedIds.length === 0}
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && handleSelectAll()}
              >
                <div className="filter-checkbox">
                  <Check className="check-icon" size={12} />
                </div>
                <span className="filter-option-label">All</span>
              </div>

              {clients.map((client) => (
                <div
                  key={client.id}
                  className={`filter-option ${localSelectedIds.includes(client.id) ? "selected" : ""}`}
                  onClick={() => handleToggleClient(client.id)}
                  role="checkbox"
                  aria-checked={localSelectedIds.includes(client.id)}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && handleToggleClient(client.id)}
                >
                  <div className="filter-checkbox">
                    <Check className="check-icon" size={12} />
                  </div>
                  <span className="filter-option-label">{client.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="filter-panel-footer">
          <button className="filter-clear-btn" onClick={handleClearAll}>
            Clear All
          </button>
          <button className="filter-apply-btn" onClick={handleApply}>
            Apply{filterCount > 0 ? `(${filterCount})` : ""}
          </button>
        </footer>
      </aside>
    </>
  );
}
