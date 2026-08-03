import { useEffect, useState, useCallback } from "react";
import { BASE } from "../api-client";

interface SearchBarProps {
  onSearch: (query: string) => void;
}

export default function SearchBar({ onSearch }: SearchBarProps) {
  const [query, setQuery] = useState("");

  const debouncedSearch = useCallback((value: string) => {
    onSearch(value);
  }, [onSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      debouncedSearch(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, debouncedSearch]);

  return (
    <div className="toolbar">
      <div className="search-container">
        <img
          src={`${BASE}/icons/svg.svg`}
          alt=""
          width="16"
          height="16"
          className="search-icon"
        />
        <input
          type="text"
          className="search-input"
          placeholder="Search clients, projects or steps..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <button className="toolbar-btn" title="Filter">
        <img
          src={`${BASE}/icons/svg-1.svg`}
          alt="Filter"
          width="18"
          height="18"
        />
      </button>
      <div className="view-toggle">
        <button className="view-toggle-btn active" title="List view">
          <img
            src={`${BASE}/icons/svg-1.svg`}
            alt="List"
            width="16"
            height="16"
          />
        </button>
        <span className="view-toggle-divider" />
        <button className="view-toggle-btn" title="Grid view">
          <img
            src={`${BASE}/icons/svg-2.svg`}
            alt="Grid"
            width="16"
            height="16"
          />
        </button>
      </div>
    </div>
  );
}
