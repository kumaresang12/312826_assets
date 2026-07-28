import { useEffect, useState } from "react";

import { getClients } from "../../api-client";
import { ClientFilterOption } from "./ClientFilterOption";
import { FilterActions } from "./FilterActions";

interface FilterPanelProps {
  selectedClients: string[];
  onApply: (clients: string[]) => void;
  onClose: () => void;
}

export function FilterPanel({ selectedClients, onApply, onClose }: FilterPanelProps) {
  const [clients, setClients] = useState<string[]>([]);
  const [draftClients, setDraftClients] = useState<string[]>(selectedClients);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    getClients()
      .then((response) => {
        if (isMounted) {
          setClients(response.clients);
        }
      })
      .catch((caught) => {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : "Unable to load clients");
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setDraftClients(selectedClients);
  }, [selectedClients]);

  function toggleClient(client: string) {
    setDraftClients((current) => current.includes(client) ? current.filter((item) => item !== client) : [...current, client]);
  }

  return (
    <div className="filter-panel" role="dialog" aria-label="Filters">
      <h2 className="filter-title">Filters</h2>
      <div className="filter-columns">
        <section className="filter-column">
          <span className="filter-label">Client</span>
          <ClientFilterOption label="All" checked={draftClients.length === 0} onChange={() => setDraftClients([])} />
          {clients.map((client) => (
            <ClientFilterOption key={client} label={client} checked={draftClients.includes(client)} onChange={() => toggleClient(client)} />
          ))}
          {error ? <p className="field-error">{error}</p> : null}
        </section>
        <section className="filter-column">
          <span className="filter-label">Project</span>
          <p className="filter-help">Project options update automatically after client selection.</p>
        </section>
        <section className="filter-column">
          <span className="filter-label">Status</span>
          <p className="filter-help">Worklist includes all task statuses.</p>
        </section>
      </div>
      <FilterActions
        selectedCount={draftClients.length}
        onClear={() => setDraftClients([])}
        onApply={() => {
          onApply(draftClients);
          onClose();
        }}
      />
    </div>
  );
}
