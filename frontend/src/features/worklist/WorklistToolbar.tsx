import { Grid3X3, ListFilter, Rows3, Search } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

interface WorklistToolbarProps {
  search: string;
  selectedClientCount: number;
  isFilterPanelOpen: boolean;
  onSearchChange: (search: string) => void;
  onToggleFilters: () => void;
}

export function WorklistToolbar({ search, selectedClientCount, isFilterPanelOpen, onSearchChange, onToggleFilters }: WorklistToolbarProps) {
  const location = useLocation();
  const isGrouped = location.pathname.includes("/grouped");

  return (
    <div className="worklist-toolbar">
      <label className="search-field">
        <span className="visually-hidden">Search worklist</span>
        <Search className="icon" size={16} aria-hidden="true" />
        <input value={search} placeholder="Search" onChange={(event) => onSearchChange(event.target.value)} />
      </label>
      <button className={`filter-button${isFilterPanelOpen ? " active" : ""}`} type="button" onClick={onToggleFilters} aria-label="Open filters">
        <ListFilter size={18} aria-hidden="true" />
        {selectedClientCount > 0 ? <span className="filter-count">{selectedClientCount}</span> : null}
      </button>
      <nav className="view-toggle" aria-label="Worklist view">
        <Link to="/worklist" className={!isGrouped ? "active" : ""} aria-label="Table view"><Rows3 size={18} aria-hidden="true" /></Link>
        <Link to="/worklist/grouped" className={isGrouped ? "active" : ""} aria-label="Grouped view"><Grid3X3 size={18} aria-hidden="true" /></Link>
      </nav>
    </div>
  );
}
