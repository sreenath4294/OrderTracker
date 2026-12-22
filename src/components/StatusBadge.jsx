export default function StatusBadge({ children = 'Inactive' }) {
  return <span className="badge badge-muted">{children}</span>;
}
