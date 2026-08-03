/**
 * FilterPanel Component
 * Slide-out panel for filtering worklist by client, project, status
 */

import { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import { getWorklistFilters } from '../api-client';
import type { FilterCategory, TaskStatus } from '../types';

export interface FilterState {
  client_ids: string[];
  project_ids: string[];
  statuses: TaskStatus[];
}

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentFilters: FilterState;
  onApply: (filters: FilterState) => void;
}

export function FilterPanel({
  isOpen,
  onClose,
  currentFilters,
  onApply,
}: FilterPanelProps) {
  const [categories, setCategories] = useState<FilterCategory[]>([]);
  const [localFilters, setLocalFilters] = useState<FilterState>(currentFilters);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      loadFilters();
      setLocalFilters(currentFilters);
    }
  }, [isOpen, currentFilters]);

  async function loadFilters() {
    try {
      setLoading(true);
      const response = await getWorklistFilters();
      setCategories(response.categories);
    } catch (error) {
      console.error('Failed to load filters:', error);
    } finally {
      setLoading(false);
    }
  }

  const toggleFilter = (category: string, optionId: string) => {
    if (optionId === 'all') {
      // Clear filters for this category
      setLocalFilters((prev) => {
        if (category === 'Client') {
          return { ...prev, client_ids: [] };
        } else if (category === 'Project') {
          return { ...prev, project_ids: [] };
        } else if (category === 'Status') {
          return { ...prev, statuses: [] };
        }
        return prev;
      });
      return;
    }

    setLocalFilters((prev) => {
      if (category === 'Client') {
        const ids = prev.client_ids.includes(optionId)
          ? prev.client_ids.filter((id) => id !== optionId)
          : [...prev.client_ids, optionId];
        return { ...prev, client_ids: ids };
      } else if (category === 'Project') {
        const ids = prev.project_ids.includes(optionId)
          ? prev.project_ids.filter((id) => id !== optionId)
          : [...prev.project_ids, optionId];
        return { ...prev, project_ids: ids };
      } else if (category === 'Status') {
        const statuses = prev.statuses.includes(optionId as TaskStatus)
          ? prev.statuses.filter((s) => s !== optionId)
          : [...prev.statuses, optionId as TaskStatus];
        return { ...prev, statuses };
      }
      return prev;
    });
  };

  const isSelected = (category: string, optionId: string): boolean => {
    if (optionId === 'all') {
      if (category === 'Client') return localFilters.client_ids.length === 0;
      if (category === 'Project') return localFilters.project_ids.length === 0;
      if (category === 'Status') return localFilters.statuses.length === 0;
      return false;
    }

    if (category === 'Client') return localFilters.client_ids.includes(optionId);
    if (category === 'Project') return localFilters.project_ids.includes(optionId);
    if (category === 'Status') return localFilters.statuses.includes(optionId as TaskStatus);
    return false;
  };

  const getActiveFilterCount = (): number => {
    return (
      localFilters.client_ids.length +
      localFilters.project_ids.length +
      localFilters.statuses.length
    );
  };

  const handleClearAll = () => {
    setLocalFilters({
      client_ids: [],
      project_ids: [],
      statuses: [],
    });
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  const filterCount = getActiveFilterCount();

  return (
    <>
      <div
        className="filter-panel-overlay"
        onClick={onClose}
        role="button"
        aria-label="Close filter panel"
        tabIndex={0}
        onKeyDown={handleKeyDown}
      />
      <div
        className="filter-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Filter tasks"
      >
        <div className="filter-panel-header">
          <h2 className="filter-panel-title">Filters</h2>
          <button
            type="button"
            className="filter-panel-close"
            onClick={onClose}
            aria-label="Close filter panel"
          >
            <X size={20} />
          </button>
        </div>

        <div className="filter-panel-body">
          {loading ? (
            <div className="loading-container">
              <div className="loading-spinner" />
            </div>
          ) : (
            categories.map((category) => (
              <div key={category.category} className="filter-section">
                <h3 className="filter-section-title">{category.category}</h3>
                <div className="filter-options">
                  {category.options.map((option) => (
                    <div
                      key={option.id}
                      className={`filter-option ${isSelected(category.category, option.id) ? 'selected' : ''}`}
                      onClick={() => toggleFilter(category.category, option.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleFilter(category.category, option.id);
                        }
                      }}
                      role="checkbox"
                      aria-checked={isSelected(category.category, option.id)}
                      tabIndex={0}
                    >
                      <div className="filter-checkbox">
                        {isSelected(category.category, option.id) && (
                          <Check size={12} />
                        )}
                      </div>
                      <span className="filter-option-label">{option.name}</span>
                      <span className="filter-option-count">({option.count})</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="filter-panel-footer">
          <button
            type="button"
            className="filter-clear-btn"
            onClick={handleClearAll}
          >
            Clear All
          </button>
          <button
            type="button"
            className="filter-apply-btn"
            onClick={handleApply}
          >
            Apply{filterCount > 0 ? ` (${filterCount})` : ''}
          </button>
        </div>
      </div>
    </>
  );
}
