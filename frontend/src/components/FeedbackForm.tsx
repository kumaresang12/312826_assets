import { useState, useEffect } from "react";
import { Send, CheckCircle, AlertCircle } from "lucide-react";
import { StarRating } from "./StarRating";
import { submitFeedback } from "../api-client";
import type { FeedbackFormData } from "../types";

interface FeedbackFormProps {
  onSuccess?: () => void;
}

interface FormErrors {
  name?: string;
  email?: string;
  rating?: string;
  comment?: string;
}

const INITIAL_FORM_DATA: FeedbackFormData = {
  name: "",
  email: "",
  rating: 0,
  comment: "",
};

export function FeedbackForm({ onSuccess }: FeedbackFormProps) {
  const [formData, setFormData] = useState<FeedbackFormData>(INITIAL_FORM_DATA);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [submitMessage, setSubmitMessage] = useState("");

  // Clear success message after 5 seconds
  useEffect(() => {
    if (submitStatus === "success") {
      const timer = setTimeout(() => {
        setSubmitStatus("idle");
        setSubmitMessage("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [submitStatus]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Name validation
    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      newErrors.name = "Name is required";
    } else if (trimmedName.length < 2) {
      newErrors.name = "Name must be at least 2 characters";
    } else if (trimmedName.length > 100) {
      newErrors.name = "Name must be less than 100 characters";
    }

    // Email validation
    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = "Please enter a valid email address";
    }

    // Rating validation
    if (!formData.rating || formData.rating < 1 || formData.rating > 5) {
      newErrors.rating = "Please select a rating";
    }

    // Comment validation
    const trimmedComment = formData.comment.trim();
    if (!trimmedComment) {
      newErrors.comment = "Comment is required";
    } else if (trimmedComment.length < 10) {
      newErrors.comment = "Comment must be at least 10 characters";
    } else if (trimmedComment.length > 2000) {
      newErrors.comment = "Comment must be less than 2000 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus("idle");

    try {
      const response = await submitFeedback({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        rating: formData.rating,
        comment: formData.comment.trim(),
      });

      setSubmitStatus("success");
      setSubmitMessage(response.message || "Feedback submitted successfully!");
      setFormData(INITIAL_FORM_DATA);
      setErrors({});
      onSuccess?.();
    } catch (error) {
      setSubmitStatus("error");
      setSubmitMessage(
        error instanceof Error ? error.message : "Failed to submit feedback. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleRatingChange = (rating: number) => {
    setFormData((prev) => ({ ...prev, rating }));
    if (errors.rating) {
      setErrors((prev) => ({ ...prev, rating: undefined }));
    }
  };

  const commentLength = formData.comment.length;
  const commentLengthClass =
    commentLength > 2000 ? "error" : commentLength > 1800 ? "warning" : "";

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Share Your Feedback</h2>
      </div>
      <div className="card-body">
        {submitStatus === "success" && (
          <div className="alert alert-success">
            <CheckCircle className="alert-icon" size={20} />
            <div className="alert-content">
              <div className="alert-title">Success!</div>
              <div className="alert-message">{submitMessage}</div>
            </div>
          </div>
        )}

        {submitStatus === "error" && (
          <div className="alert alert-error">
            <AlertCircle className="alert-icon" size={20} />
            <div className="alert-content">
              <div className="alert-title">Error</div>
              <div className="alert-message">{submitMessage}</div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="name" className="form-label required">
              Your Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className={`form-input ${errors.name ? "error" : ""}`}
              placeholder="Enter your name"
              maxLength={100}
              disabled={isSubmitting}
            />
            {errors.name && (
              <div className="form-error">
                <AlertCircle size={14} />
                {errors.name}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email" className="form-label required">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className={`form-input ${errors.email ? "error" : ""}`}
              placeholder="Enter your email"
              disabled={isSubmitting}
            />
            {errors.email && (
              <div className="form-error">
                <AlertCircle size={14} />
                {errors.email}
              </div>
            )}
            <div className="form-helper">We'll never share your email publicly</div>
          </div>

          <div className="form-group">
            <label className="form-label required star-rating-label">
              Product Rating
            </label>
            <StarRating
              value={formData.rating}
              onChange={handleRatingChange}
              disabled={isSubmitting}
            />
            {errors.rating && (
              <div className="form-error">
                <AlertCircle size={14} />
                {errors.rating}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="comment" className="form-label required">
              Your Feedback
            </label>
            <textarea
              id="comment"
              name="comment"
              value={formData.comment}
              onChange={handleInputChange}
              className={`form-textarea ${errors.comment ? "error" : ""}`}
              placeholder="Tell us about your experience with the product..."
              rows={5}
              maxLength={2000}
              disabled={isSubmitting}
            />
            <div className={`char-count ${commentLengthClass}`}>
              {commentLength}/2000 characters
            </div>
            {errors.comment && (
              <div className="form-error">
                <AlertCircle size={14} />
                {errors.comment}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={isSubmitting}
            style={{ width: "100%" }}
          >
            {isSubmitting ? (
              <>
                <span className="loading-spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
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
  );
}
