import { Search, SlidersHorizontal } from "lucide-react";

interface WorklistHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterCount: number;
  onFilterClick: () => void;
}

export default function WorklistHeader({
  searchQuery,
  onSearchChange,
  filterCount,
  onFilterClick,
}: WorklistHeaderProps) {
  return (
    <div className="worklist-header">
      <div className="worklist-header-left">
        <div className="search-input-wrapper">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="Search clients, projects or steps..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>
      <div className="worklist-header-right">
        <button
          className={`filter-btn ${filterCount > 0 ? "active" : ""}`}
          onClick={onFilterClick}
        >
          <SlidersHorizontal size={16} />
          Filters
          {filterCount > 0 && (
            <span className="filter-count">{filterCount}</span>
          )}
        </button>
      </div>
    </div>
  );
}
