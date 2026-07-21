import { useState } from "react";
import { BASE } from "../api-client";
import type { Client, TaskStatus } from "../types";

interface FilterPanelProps {
  clients: Client[];
  selectedClientIds: string[];
  selectedStatuses: TaskStatus[];
  onApply: (clientIds: string[], statuses: TaskStatus[]) => void;
  onClose: () => void;
}

const ALL_STATUSES: TaskStatus[] = ["Review", "Approval", "Input Required", "Completed"];

export default function FilterPanel({
  clients,
  selectedClientIds,
  selectedStatuses,
  onApply,
  onClose,
}: FilterPanelProps) {
  const [localClientIds, setLocalClientIds] = useState<string[]>(selectedClientIds);
  const [localStatuses, setLocalStatuses] = useState<TaskStatus[]>(selectedStatuses);

  const handleClientToggle = (clientId: string) => {
    setLocalClientIds((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId]
    );
  };

  const handleStatusToggle = (status: TaskStatus) => {
    setLocalStatuses((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status]
    );
  };

  const handleAllClients = () => {
    if (localClientIds.length === clients.length) {
      setLocalClientIds([]);
    } else {
      setLocalClientIds(clients.map((c) => c.id));
    }
  };

  const handleAllStatuses = () => {
    if (localStatuses.length === ALL_STATUSES.length) {
      setLocalStatuses([]);
    } else {
      setLocalStatuses([...ALL_STATUSES]);
    }
  };

  const handleClearAll = () => {
    setLocalClientIds([]);
    setLocalStatuses([]);
  };

  const handleApply = () => {
    onApply(localClientIds, localStatuses);
  };

  const filterCount = localClientIds.length + localStatuses.length;

  const allClientsSelected = localClientIds.length === clients.length;
  const allStatusesSelected = localStatuses.length === ALL_STATUSES.length;

  return (
    <div className="filter-overlay" onClick={onClose}>
      <div className="filter-panel" onClick={(e) => e.stopPropagation()}>
        <div className="filter-panel-header">
          <span className="filter-panel-title">Filters</span>
        </div>

        <div className="filter-panel-body">
          {/* Client Column */}
          <div className="filter-column client">
            <span className="filter-column-title">Client</span>
            <div className="filter-options">
              <label className="filter-option" onClick={handleAllClients}>
                <div className={`filter-checkbox ${allClientsSelected ? "checked" : ""}`}>
                  {allClientsSelected && (
                    <img src={`${BASE}/icons/material.svg`} alt="" width="12" height="12" />
                  )}
                </div>
                <span className="filter-option-label">All</span>
              </label>
              {clients.map((client) => (
                <label
                  key={client.id}
                  className="filter-option"
                  onClick={() => handleClientToggle(client.id)}
                >
                  <div className={`filter-checkbox ${localClientIds.includes(client.id) ? "checked" : ""}`}>
                    {localClientIds.includes(client.id) && (
                      <img src={`${BASE}/icons/material.svg`} alt="" width="12" height="12" />
                    )}
                  </div>
                  <span className="filter-option-label">{client.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Task/Status Column */}
          <div className="filter-column task">
            <span className="filter-column-title">Task</span>
            <div className="filter-options">
              <label className="filter-option" onClick={handleAllStatuses}>
                <div className={`filter-checkbox ${allStatusesSelected ? "checked" : ""}`}>
                  {allStatusesSelected && (
                    <img src={`${BASE}/icons/material.svg`} alt="" width="12" height="12" />
                  )}
                </div>
                <span className="filter-option-label">All</span>
              </label>
              {ALL_STATUSES.map((status) => (
                <label
                  key={status}
                  className="filter-option"
                  onClick={() => handleStatusToggle(status)}
                >
                  <div className={`filter-checkbox ${localStatuses.includes(status) ? "checked" : ""}`}>
                    {localStatuses.includes(status) && (
                      <img src={`${BASE}/icons/material.svg`} alt="" width="12" height="12" />
                    )}
                  </div>
                  <span className="filter-option-label">{status}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="filter-panel-footer">
          <button className="filter-clear-btn" onClick={handleClearAll}>
            Clear All
          </button>
          <button className="filter-apply-btn" onClick={handleApply}>
            Apply{filterCount > 0 ? `(${filterCount})` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}
