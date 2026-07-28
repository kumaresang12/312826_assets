import { useEffect, useState } from "react";

import { getTasks } from "../api-client";
import { FilterPanel } from "../features/filters/FilterPanel";
import { Pagination } from "../features/worklist/Pagination";
import { WorklistTable } from "../features/worklist/WorklistTable";
import { WorklistToolbar } from "../features/worklist/WorklistToolbar";
import { useWorklistState } from "../state/WorklistStateContext";
import type { TasksResponse } from "../types";

export function WorklistTablePage() {
  const { state, setSearch, setSelectedClients, setPage, setPageSize, setFilterPanelOpen, setViewMode } = useWorklistState();
  const [data, setData] = useState<TasksResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setViewMode("table");
  }, [setViewMode]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);
    getTasks({ page: state.page, pageSize: state.pageSize, clients: state.selectedClients, search: state.search })
      .then((response) => {
        if (isMounted) {
          setData(response);
        }
      })
      .catch((caught) => {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : "Unable to load worklist");
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false);
        }
      });
    return () => {
      isMounted = false;
    };
  }, [state.page, state.pageSize, state.search, state.selectedClients, refreshKey]);

  return (
    <div className="worklist-page">
      <div className="page-heading">
        <h1>My Worklist</h1>
        <p>Track review, approval, and input-required tasks across clients and projects.</p>
      </div>
      <WorklistToolbar
        search={state.search}
        selectedClientCount={state.selectedClients.length}
        isFilterPanelOpen={state.isFilterPanelOpen}
        onSearchChange={setSearch}
        onToggleFilters={() => setFilterPanelOpen(!state.isFilterPanelOpen)}
      />
      {state.isFilterPanelOpen ? (
        <FilterPanel selectedClients={state.selectedClients} onApply={setSelectedClients} onClose={() => setFilterPanelOpen(false)} />
      ) : null}
      {isLoading ? <div className="state-card"><h2>Loading worklist</h2><p>Fetching assigned tasks...</p></div> : null}
      {error ? <div className="state-card"><h2>Unable to load worklist</h2><p>{error}</p></div> : null}
      {!isLoading && !error && data && data.items.length === 0 ? <div className="state-card"><h2>No tasks found</h2><p>Adjust your search or filters to see more worklist items.</p></div> : null}
      {!isLoading && !error && data && data.items.length > 0 ? (
        <>
          <WorklistTable tasks={data.items} onCompleted={() => setRefreshKey((current) => current + 1)} />
          <Pagination
            pagination={data.pagination}
            pageSizeLabel="Rows per page"
            pageSizeOptions={[5, 10, 15]}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </>
      ) : null}
    </div>
  );
}
