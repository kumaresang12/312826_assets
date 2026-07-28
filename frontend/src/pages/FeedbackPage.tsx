import FeedbackForm from "../components/FeedbackForm";

export default function FeedbackPage() {
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Submit Feedback</h1>
        <p className="page-description">
          We value your feedback. Please rate your experience and share your thoughts with us.
        </p>
      </div>
      <FeedbackForm />
    </>
  );
}
