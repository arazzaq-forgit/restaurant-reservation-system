export default function EmptyState({ icon, title, message, action }) {
  return (
    <div className="empty-state fade-in">
      {icon}
      <h3>{title}</h3>
      <p className="muted">{message}</p>
      {action}
    </div>
  );
}
