import { Link } from "react-router-dom";

interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="placeholder-page">
      <h1>{title}</h1>
      <p>{description ?? "This workspace section is ready for future workflows."}</p>
      <Link className="placeholder-link" to="/worklist">Open My Worklist</Link>
    </div>
  );
}
