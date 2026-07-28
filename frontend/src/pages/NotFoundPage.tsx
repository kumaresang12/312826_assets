import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="placeholder-page">
      <h1>Page not found</h1>
      <p>The route you requested is not available in this workspace.</p>
      <Link className="placeholder-link" to="/">Return to Reinvent</Link>
    </div>
  );
}
