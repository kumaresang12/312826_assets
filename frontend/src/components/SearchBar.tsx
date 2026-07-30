/**
 * SearchBar component with filter and view toggle
 */

import { useState, useEffect } from "react";
import { BASE } from "../api-client";

interface SearchBarProps {
  onSearch: (query: string) => void;
  initialValue?: string;
}

export default function SearchBar({ onSearch, initialValue = "" }: SearchBarProps) {
  const [value, setValue] = useState(initialValue);
  const [activeView, setActiveView] = useState<"list" | "grid">("list");

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(value);
    }, 300);

    return () => clearTimeout(timer);
  }, [value, onSearch]);

  return (
    <div className="toolbar">
      <div className="search-container">
        <img
          src={`${BASE}/icons/svg.svg`}
          alt=""
          width={16}
          height={16}
          className="search-icon"
        />
        <input
          type="text"
          className="search-input"
          placeholder="Search clients, projects or steps..."
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>

      <button className="toolbar-btn" aria-label="Filter">
        <img
          src={`${BASE}/icons/svg-1.svg`}
          alt=""
          width={18}
          height={18}
          style={{ 
            width: "18px", 
            height: "18px",
            filter: "none"
          }}
        />
      </button>

      <div className="view-toggle">
        <button
          className={`view-toggle-btn ${activeView === "list" ? "active" : ""}`}
          onClick={() => setActiveView("list")}
          aria-label="List view"
        >
          <img
            src={`${BASE}/icons/svg-1.svg`}
            alt=""
            width={16}
            height={16}
          />
        </button>
        <div className="view-toggle-divider" />
        <button
          className={`view-toggle-btn ${activeView === "grid" ? "active" : ""}`}
          onClick={() => setActiveView("grid")}
          aria-label="Grid view"
        >
          <img
            src={`${BASE}/icons/svg-2.svg`}
            alt=""
            width={16}
            height={16}
          />
        </button>
      </div>
    </div>
  );
}
