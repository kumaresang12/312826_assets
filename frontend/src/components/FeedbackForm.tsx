import { useState } from "react";
import { Send, CheckCircle, AlertCircle } from "lucide-react";
import StarRating from "./StarRating";
import { submitFeedback } from "../api-client";
import type { FeedbackCreate } from "../types";

const MAX_COMMENT_LENGTH = 1000;

interface FormState {
  rating: number;
  comment: string;
}

export default function FeedbackForm() {
  const [formData, setFormData] = useState<FormState>({ rating: 0, comment: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [validationError, setValidationError] = useState("");

  const charCount = formData.comment.length;
  const charCountStatus = charCount > MAX_COMMENT_LENGTH ? "error" : charCount > 900 ? "warning" : "";

  const handleRatingChange = (rating: number) => {
    setFormData((prev) => ({ ...prev, rating }));
    setValidationError("");
  };

  const handleCommentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    if (value.length <= MAX_COMMENT_LENGTH) {
      setFormData((prev) => ({ ...prev, comment: value }));
    }
  };

  const resetForm = () => {
    setFormData({ rating: 0, comment: "" });
    setValidationError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate rating
    if (formData.rating === 0) {
      setValidationError("Please select a rating");
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus("idle");
    setErrorMessage("");

    try {
      const feedbackData: FeedbackCreate = {
        rating: formData.rating,
        comment: formData.comment.trim() || null,
      };

      await submitFeedback(feedbackData);
      setSubmitStatus("success");
      resetForm();

      // Reset success message after 5 seconds
      setTimeout(() => {
        setSubmitStatus("idle");
      }, 5000);
    } catch (error) {
      setSubmitStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Failed to submit feedback");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="feedback-form-container">
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Share Your Feedback</h2>
        </div>
        <div className="card-body">
          {submitStatus === "success" && (
            <div className="alert alert-success">
              <CheckCircle className="alert-icon" />
              <div>
                <strong>Thank you!</strong> Your feedback has been submitted successfully.
              </div>
            </div>
          )}

          {submitStatus === "error" && (
            <div className="alert alert-error">
              <AlertCircle className="alert-icon" />
              <div>
                <strong>Error:</strong> {errorMessage}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">How would you rate your experience?</label>
              <StarRating
                value={formData.rating}
                onChange={handleRatingChange}
                disabled={isSubmitting}
              />
              {validationError && (
                <p className="form-error">
                  <AlertCircle size={14} />
                  {validationError}
                </p>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="comment">
                Additional Comments
              </label>
              <textarea
                id="comment"
                className="form-textarea"
                placeholder="Share your thoughts (optional)"
                value={formData.comment}
                onChange={handleCommentChange}
                disabled={isSubmitting}
              />
              <div className={`char-counter ${charCountStatus}`}>
                {charCount}/{MAX_COMMENT_LENGTH}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={isSubmitting || formData.rating === 0}
              style={{ width: "100%" }}
            >
              {isSubmitting ? (
                <>
                  <span className="loading-spinner" style={{ width: 18, height: 18 }} />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={18} />
                  Submit Feedback
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
