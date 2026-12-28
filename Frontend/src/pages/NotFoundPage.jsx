import { Link } from "react-router-dom";
import { EmptyState } from "../components/Feedback.jsx";

export default function NotFoundPage() {
  return (
    <div className="container page">
      <EmptyState title="We can't find that page" text="The link may be old, or the page may have moved.">
        <Link to="/" className="btn btn-primary">
          Back to home
        </Link>
      </EmptyState>
    </div>
  );
}
