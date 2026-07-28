import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type WorklistViewMode = "table" | "grouped";

export interface WorklistViewState {
  viewMode: WorklistViewMode;
  search: string;
  selectedClients: string[];
  page: number;
  pageSize: number;
  groupedPage: number;
  groupedPageSize: number;
  isFilterPanelOpen: boolean;
}

interface WorklistStateContextValue {
  state: WorklistViewState;
  setViewMode: (viewMode: WorklistViewMode) => void;
  setSearch: (search: string) => void;
  setSelectedClients: (clients: string[]) => void;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
  setGroupedPage: (page: number) => void;
  setGroupedPageSize: (pageSize: number) => void;
  setFilterPanelOpen: (isOpen: boolean) => void;
}

const WorklistStateContext = createContext<WorklistStateContextValue | undefined>(undefined);

export function WorklistStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorklistViewState>({
    viewMode: "table",
    search: "",
    selectedClients: [],
    page: 1,
    pageSize: 10,
    groupedPage: 1,
    groupedPageSize: 5,
    isFilterPanelOpen: false,
  });

  const value = useMemo<WorklistStateContextValue>(
    () => ({
      state,
      setViewMode: (viewMode: WorklistViewMode) => setState((current: WorklistViewState) => ({ ...current, viewMode })),
      setSearch: (search: string) => setState((current: WorklistViewState) => ({ ...current, search, page: 1, groupedPage: 1 })),
      setSelectedClients: (selectedClients: string[]) => setState((current: WorklistViewState) => ({ ...current, selectedClients, page: 1, groupedPage: 1 })),
      setPage: (page: number) => setState((current: WorklistViewState) => ({ ...current, page })),
      setPageSize: (pageSize: number) => setState((current: WorklistViewState) => ({ ...current, pageSize, page: 1 })),
      setGroupedPage: (groupedPage: number) => setState((current: WorklistViewState) => ({ ...current, groupedPage })),
      setGroupedPageSize: (groupedPageSize: number) => setState((current: WorklistViewState) => ({ ...current, groupedPageSize, groupedPage: 1 })),
      setFilterPanelOpen: (isFilterPanelOpen: boolean) => setState((current: WorklistViewState) => ({ ...current, isFilterPanelOpen })),
    }),
    [state],
  );

  return <WorklistStateContext.Provider value={value}>{children}</WorklistStateContext.Provider>;
}

export function useWorklistState(): WorklistStateContextValue {
  const value = useContext(WorklistStateContext);
  if (!value) {
    throw new Error("useWorklistState must be used within WorklistStateProvider");
  }
  return value;
}
