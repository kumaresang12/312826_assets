import { useState } from "react";
import { Star } from "lucide-react";

interface StarRatingProps {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}

const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very Good", "Excellent"];

export function StarRating({ value, onChange, disabled = false }: StarRatingProps) {
  const [hoveredRating, setHoveredRating] = useState(0);

  const handleMouseEnter = (rating: number) => {
    if (!disabled) {
      setHoveredRating(rating);
    }
  };

  const handleMouseLeave = () => {
    setHoveredRating(0);
  };

  const handleClick = (rating: number) => {
    if (!disabled) {
      onChange(rating);
    }
  };

  const displayRating = hoveredRating || value;

  return (
    <div className="star-rating-container">
      <div
        className="star-rating"
        onMouseLeave={handleMouseLeave}
        role="group"
        aria-label="Rating selection"
      >
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            key={rating}
            type="button"
            className={`star-button ${rating <= displayRating ? "filled" : ""} ${
              rating <= hoveredRating ? "hovered" : ""
            }`}
            onClick={() => handleClick(rating)}
            onMouseEnter={() => handleMouseEnter(rating)}
            disabled={disabled}
            aria-label={`Rate ${rating} out of 5 stars`}
            aria-pressed={rating <= value}
          >
            <Star
              size={28}
              fill={rating <= displayRating ? "currentColor" : "none"}
              strokeWidth={1.5}
            />
          </button>
        ))}
        {displayRating > 0 && (
          <span className="star-rating-text">{RATING_LABELS[displayRating]}</span>
        )}
      </div>
    </div>
  );
}
