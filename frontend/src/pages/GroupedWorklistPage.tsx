import { useEffect, useState } from "react";

import { getGroupedTasks } from "../api-client";
import { FilterPanel } from "../features/filters/FilterPanel";
import { ClientGroupCard } from "../features/worklist/ClientGroupCard";
import { Pagination } from "../features/worklist/Pagination";
import { WorklistToolbar } from "../features/worklist/WorklistToolbar";
import { useWorklistState } from "../state/WorklistStateContext";
import type { GroupedTasksResponse } from "../types";
import { formatCount } from "../utils/formatCounts";

export function GroupedWorklistPage() {
  const { state, setSearch, setSelectedClients, setGroupedPage, setGroupedPageSize, setFilterPanelOpen, setViewMode } = useWorklistState();
  const [data, setData] = useState<GroupedTasksResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    setViewMode("grouped");
  }, [setViewMode]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);
    getGroupedTasks({ page: state.groupedPage, pageSize: state.groupedPageSize, clients: state.selectedClients, search: state.search })
      .then((response) => {
        if (isMounted) {
          setData(response);
        }
      })
      .catch((caught) => {
        if (isMounted) {
          setError(caught instanceof Error ? caught.message : "Unable to load grouped worklist");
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
  }, [state.groupedPage, state.groupedPageSize, state.search, state.selectedClients, refreshKey]);

  const summaryText = data
    ? `${formatCount(data.summary.totalTasks, "task")} across ${formatCount(data.summary.totalClients, "client")}`
    : undefined;

  return (
    <div className="worklist-page">
      <div className="page-heading">
        <h1>My Worklist</h1>
        <p>{summaryText ?? "Review client and project work grouped by assignment."}</p>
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
      {isLoading ? <div className="state-card"><h2>Loading grouped worklist</h2><p>Fetching clients and projects...</p></div> : null}
      {error ? <div className="state-card"><h2>Unable to load grouped worklist</h2><p>{error}</p></div> : null}
      {!isLoading && !error && data && data.clients.length === 0 ? <div className="state-card"><h2>No groups found</h2><p>Adjust your search or filters to see grouped worklist items.</p></div> : null}
      {!isLoading && !error && data && data.clients.length > 0 ? (
        <>
          <div className="grouped-card">
            {data.clients.map((client) => (
              <ClientGroupCard key={client.client} client={client} onCompleted={() => setRefreshKey((current) => current + 1)} />
            ))}
          </div>
          <Pagination
            pagination={data.pagination}
            pageSizeLabel="Clients per page"
            pageSizeOptions={[2, 5, 10]}
            onPageChange={setGroupedPage}
            onPageSizeChange={setGroupedPageSize}
            summaryText={summaryText}
          />
        </>
      ) : null}
    </div>
  );
}
