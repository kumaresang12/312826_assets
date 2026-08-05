import { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import type { FiltersResponse, TaskStatus } from '../types';

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FiltersResponse | null;
  selectedClientIds: string[];
  selectedStatuses: TaskStatus[];
  onApply: (clientIds: string[], statuses: TaskStatus[]) => void;
}

export default function FilterPanel({
  isOpen,
  onClose,
  filters,
  selectedClientIds,
  selectedStatuses,
  onApply,
}: FilterPanelProps) {
  const [localClientIds, setLocalClientIds] = useState<string[]>(selectedClientIds);
  const [localStatuses, setLocalStatuses] = useState<TaskStatus[]>(selectedStatuses);

  // Sync local state when props change
  useEffect(() => {
    setLocalClientIds(selectedClientIds);
    setLocalStatuses(selectedStatuses);
  }, [selectedClientIds, selectedStatuses]);

  const toggleClient = (clientId: string) => {
    setLocalClientIds((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId]
    );
  };

  const toggleStatus = (status: TaskStatus) => {
    setLocalStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    );
  };

  const handleClearAll = () => {
    setLocalClientIds([]);
    setLocalStatuses([]);
  };

  const handleApply = () => {
    onApply(localClientIds, localStatuses);
    onClose();
  };

  const totalSelected = localClientIds.length + localStatuses.length;

  if (!isOpen) return null;

  return (
    <div className="filter-overlay" onClick={onClose}>
      <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
        <div className="filter-header">
          <h2 className="filter-title">Filters</h2>
          <button className="filter-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="filter-body">
          {filters && (
            <>
              <div className="filter-section">
                <h3 className="filter-section-title">Client</h3>
                <div
                  className="filter-option"
                  onClick={() => setLocalClientIds([])}
                >
                  <div
                    className={`filter-checkbox ${
                      localClientIds.length === 0 ? 'checked' : ''
                    }`}
                  >
                    {localClientIds.length === 0 && (
                      <Check className="filter-checkbox-icon" />
                    )}
                  </div>
                  <span className="filter-option-label">All</span>
                </div>
                {filters.clients.map((client) => (
                  <div
                    key={client.id}
                    className="filter-option"
                    onClick={() => toggleClient(client.id)}
                  >
                    <div
                      className={`filter-checkbox ${
                        localClientIds.includes(client.id) ? 'checked' : ''
                      }`}
                    >
                      {localClientIds.includes(client.id) && (
                        <Check className="filter-checkbox-icon" />
                      )}
                    </div>
                    <span className="filter-option-label">{client.name}</span>
                    <span className="filter-option-count">
                      ({client.task_count})
                    </span>
                  </div>
                ))}
              </div>

              <div className="filter-section">
                <h3 className="filter-section-title">Status</h3>
                {filters.statuses.map((status) => (
                  <div
                    key={status.value}
                    className="filter-option"
                    onClick={() => toggleStatus(status.value)}
                  >
                    <div
                      className={`filter-checkbox ${
                        localStatuses.includes(status.value) ? 'checked' : ''
                      }`}
                    >
                      {localStatuses.includes(status.value) && (
                        <Check className="filter-checkbox-icon" />
                      )}
                    </div>
                    <span className="filter-option-label">{status.label}</span>
                    <span className="filter-option-count">({status.count})</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="filter-footer">
          <button className="filter-clear" onClick={handleClearAll}>
            Clear All
          </button>
          <button className="filter-apply" onClick={handleApply}>
            Apply{totalSelected > 0 && ` (${totalSelected})`}
          </button>
        </div>
      </div>
    </div>
  );
}
