import { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { getWorklistFilters } from '../api-client';
import type { FilterClient } from '../types';

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedClientIds: string[];
  onApply: (clientIds: string[]) => void;
}

export default function FilterPanel({
  isOpen,
  onClose,
  selectedClientIds,
  onApply,
}: FilterPanelProps) {
  const [clients, setClients] = useState<FilterClient[]>([]);
  const [selected, setSelected] = useState<string[]>(selectedClientIds);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelected(selectedClientIds);
      fetchFilters();
    }
  }, [isOpen, selectedClientIds]);

  const fetchFilters = async () => {
    setIsLoading(true);
    try {
      const data = await getWorklistFilters();
      setClients(data.clients);
    } catch (error) {
      console.error('Failed to fetch filters:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = (clientId: string) => {
    setSelected((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId]
    );
  };

  const handleToggleAll = () => {
    if (selected.length === 0) {
      // Select all
      setSelected(clients.map((c) => c.id));
    } else {
      // Deselect all
      setSelected([]);
    }
  };

  const handleClearAll = () => {
    setSelected([]);
  };

  const handleApply = () => {
    onApply(selected);
    onClose();
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  const isAllSelected = selected.length === 0;
  const filterCount = selected.length;

  return (
    <div className="filter-overlay" onClick={handleOverlayClick}>
      <div className="filter-panel" role="dialog" aria-labelledby="filter-title">
        <div className="filter-header">
          <h2 id="filter-title" className="filter-title">
            Filters
          </h2>
          <button className="filter-close" onClick={onClose} aria-label="Close filters">
            <X size={20} />
          </button>
        </div>

        <div className="filter-body">
          {isLoading ? (
            <div className="loading-container" style={{ padding: '32px' }}>
              <div className="loading-spinner" style={{ width: '24px', height: '24px' }}></div>
              <span className="loading-text">Loading filters...</span>
            </div>
          ) : (
            <div className="filter-section">
              <div className="filter-section-title">Clients</div>

              {/* All option */}
              <div className="filter-option" onClick={handleToggleAll}>
                <div className={`filter-checkbox ${isAllSelected ? 'checked' : ''}`}>
                  {isAllSelected && <Check size={12} className="filter-checkbox-icon" />}
                </div>
                <span className="filter-option-label">All</span>
              </div>

              {/* Client options */}
              {clients.map((client) => {
                const isChecked = selected.includes(client.id);
                return (
                  <div
                    key={client.id}
                    className="filter-option"
                    onClick={() => handleToggle(client.id)}
                  >
                    <div className={`filter-checkbox ${isChecked ? 'checked' : ''}`}>
                      {isChecked && <Check size={12} className="filter-checkbox-icon" />}
                    </div>
                    <span className="filter-option-label">{client.name}</span>
                    <span className="filter-option-count">{client.taskCount} tasks</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="filter-footer">
          <button className="filter-clear-btn" onClick={handleClearAll}>
            Clear All
          </button>
          <button className="filter-apply-btn" onClick={handleApply}>
            Apply{filterCount > 0 ? `(${filterCount})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}
