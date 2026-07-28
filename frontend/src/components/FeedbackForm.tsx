import { useState } from "react";
import { Star, CheckCircle, AlertCircle, Send } from "lucide-react";
import { submitFeedback } from "../api-client";
import type { FeedbackCategory, FeedbackCreate, FeedbackTag } from "../types";
import { CATEGORY_LABELS, TAG_LABELS, RATING_LABELS } from "../types";

const ALL_CATEGORIES: FeedbackCategory[] = [
  "customer_feedback",
  "employee_satisfaction",
];

const ALL_TAGS: FeedbackTag[] = [
  "product",
  "support",
  "workplace",
  "management",
  "compensation",
  "general",
];

export default function FeedbackForm() {
  const [formData, setFormData] = useState<FeedbackCreate>({
    rating: 0,
    comment: "",
    category: "" as FeedbackCategory,
    tags: [],
  });
  const [hoverRating, setHoverRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleTagToggle = (tag: FeedbackTag) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!formData.rating) {
      setError("Rating is required");
      return;
    }
    if (!formData.category) {
      setError("Category is required");
      return;
    }
    if (formData.comment.trim().length < 10) {
      setError("Comment must be at least 10 characters");
      return;
    }
    if (formData.comment.length > 1000) {
      setError("Comment must not exceed 1000 characters");
      return;
    }

    setIsSubmitting(true);

    try {
      await submitFeedback(formData);
      setSuccess(true);
      setFormData({
        rating: 0,
        comment: "",
        category: "" as FeedbackCategory,
        tags: [],
      });
      // Reset success message after 5 seconds
      setTimeout(() => setSuccess(false), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit feedback");
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayRating = hoverRating || formData.rating;

  return (
    <div className="feedback-form-container">
      <div className="form-card">
        <h1 className="form-title">Feedback Form</h1>
        <p className="form-subtitle">
          We value your feedback. Please share your thoughts with us.
        </p>

        {success && (
          <div className="alert alert-success">
            <CheckCircle size={20} />
            <span>Thank you for your feedback!</span>
          </div>
        )}

        {error && (
          <div className="alert alert-error">
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="feedback-form">
          {/* Category Selection */}
          <div className="form-group">
            <label className="form-label">
              Category <span className="required">*</span>
            </label>
            <select
              className="form-select"
              value={formData.category}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  category: e.target.value as FeedbackCategory,
                }))
              }
              required
            >
              <option value="">Select category...</option>
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          {/* Rating */}
          <div className="form-group">
            <label className="form-label">
              Rating <span className="required">*</span>
            </label>
            <div className="star-rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`star-button ${
                    star <= displayRating ? "star-filled" : "star-empty"
                  }`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() =>
                    setFormData((prev) => ({ ...prev, rating: star }))
                  }
                  aria-label={`Rate ${star} stars - ${RATING_LABELS[star]}`}
                >
                  <Star
                    size={32}
                    fill={star <= displayRating ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
            <div className="rating-labels">
              {displayRating > 0 && (
                <span className="rating-label">{RATING_LABELS[displayRating]}</span>
              )}
            </div>
          </div>

          {/* Comment */}
          <div className="form-group">
            <label className="form-label">
              Your Feedback <span className="required">*</span>
            </label>
            <textarea
              className="form-textarea"
              value={formData.comment}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, comment: e.target.value }))
              }
              placeholder="Please share your detailed feedback here..."
              rows={5}
              maxLength={1000}
              required
            />
            <div className="char-counter">
              <span
                className={
                  formData.comment.length < 10
                    ? "char-warning"
                    : formData.comment.length > 900
                    ? "char-warning"
                    : ""
                }
              >
                {formData.comment.length}/1000 characters
              </span>
              {formData.comment.length > 0 && formData.comment.length < 10 && (
                <span className="char-hint">
                  {10 - formData.comment.length} more needed
                </span>
              )}
            </div>
          </div>

          {/* Tags */}
          <div className="form-group">
            <label className="form-label">Tags (optional)</label>
            <div className="tags-grid">
              {ALL_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className={`tag-button ${
                    formData.tags.includes(tag) ? "tag-selected" : ""
                  }`}
                  onClick={() => handleTagToggle(tag)}
                >
                  {TAG_LABELS[tag]}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="submit-button"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <span className="button-loading">Submitting...</span>
            ) : (
              <>
                <Send size={18} />
                <span>Submit Feedback</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
