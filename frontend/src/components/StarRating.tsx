import { useState } from "react";
import { Star } from "lucide-react";

interface StarRatingProps {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}

const ratingLabels = [
  "",
  "Poor - Needs significant improvement",
  "Fair - Below expectations",
  "Good - Meets expectations",
  "Very Good - Exceeds expectations",
  "Excellent - Outstanding experience",
];

export default function StarRating({ value, onChange, disabled = false }: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState(0);

  const handleClick = (rating: number) => {
    if (!disabled) {
      onChange(rating);
    }
  };

  const handleMouseEnter = (rating: number) => {
    if (!disabled) {
      setHoverValue(rating);
    }
  };

  const handleMouseLeave = () => {
    setHoverValue(0);
  };

  const displayValue = hoverValue || value;

  return (
    <div>
      <div className="star-rating" onMouseLeave={handleMouseLeave}>
        {[1, 2, 3, 4, 5].map((rating) => {
          const isFilled = rating <= displayValue;
          const isHovered = hoverValue > 0 && rating <= hoverValue;
          
          return (
            <button
              key={rating}
              type="button"
              className="star-button"
              onClick={() => handleClick(rating)}
              onMouseEnter={() => handleMouseEnter(rating)}
              disabled={disabled}
              aria-label={`Rate ${rating} out of 5 stars`}
            >
              <Star
                className={`star-icon ${isFilled ? "filled" : "empty"} ${isHovered ? "hovered" : ""}`}
                fill={isFilled ? "currentColor" : "none"}
              />
            </button>
          );
        })}
      </div>
      {displayValue > 0 && (
        <p className="rating-label">{ratingLabels[displayValue]}</p>
      )}
    </div>
  );
}
