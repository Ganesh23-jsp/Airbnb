// Small shared pieces for loading, errors and empty lists
export function Spinner({ label = "Loading..." }) {
  return (
    <p className="state-message" role="status">
      {label}
    </p>
  );
}

export function ErrorNote({ message }) {
  if (!message) return null;

  return (
    <p className="form-error" role="alert">
      {message}
    </p>
  );
}

export function EmptyState({ title, text, children }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{status}</span>;
}
