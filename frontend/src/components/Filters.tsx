import { Download, RotateCcw } from "lucide-react";
import { exportFeedbackCSV, downloadCSV } from "../api-client";

interface FiltersProps {
  startDate: string;
  endDate: string;
  ratings: number[];
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onRatingsChange: (ratings: number[]) => void;
  onClearFilters: () => void;
}

export default function Filters({
  startDate,
  endDate,
  ratings,
  onStartDateChange,
  onEndDateChange,
  onRatingsChange,
  onClearFilters,
}: FiltersProps) {
  const toggleRating = (rating: number) => {
    if (ratings.includes(rating)) {
      onRatingsChange(ratings.filter((r) => r !== rating));
    } else {
      onRatingsChange([...ratings, rating]);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await exportFeedbackCSV(
        startDate ? new Date(startDate).toISOString() : undefined,
        endDate ? new Date(endDate).toISOString() : undefined,
        ratings.length > 0 ? ratings : undefined
      );
      downloadCSV(blob);
    } catch (error) {
      console.error("Failed to export CSV:", error);
      alert("Failed to export CSV. Please try again.");
    }
  };

  const hasActiveFilters = startDate || endDate || ratings.length > 0;

  return (
    <div className="filters-section">
      <div className="filter-group">
        <label className="filter-label">From Date</label>
        <input
          type="date"
          className="filter-input"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
        />
      </div>

      <div className="filter-group">
        <label className="filter-label">To Date</label>
        <input
          type="date"
          className="filter-input"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
        />
      </div>

      <div className="filter-group">
        <label className="filter-label">Rating Filter</label>
        <div className="rating-filter-group">
          {[1, 2, 3, 4, 5].map((rating) => (
            <label
              key={rating}
              className={`rating-checkbox ${ratings.includes(rating) ? "active" : ""}`}
            >
              <input
                type="checkbox"
                checked={ratings.includes(rating)}
                onChange={() => toggleRating(rating)}
              />
              {rating}★
            </label>
          ))}
        </div>
      </div>

      <div className="filter-group" style={{ marginLeft: "auto" }}>
        <label className="filter-label">&nbsp;</label>
        <div style={{ display: "flex", gap: "var(--spacing-2)" }}>
          {hasActiveFilters && (
            <button className="btn btn-secondary" onClick={onClearFilters}>
              <RotateCcw size={16} />
              Clear
            </button>
          )}
          <button className="btn btn-primary" onClick={handleExport}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>
    </div>
  );
}
