import { IconAlert } from './Icons';

// A reusable confirmation dialog to replace window.confirm(), matching the
// app's visual language and giving clear, specific copy about the action.
export default function ConfirmModal({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Never mind',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="modal-card fade-in" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.5rem' }}>
          <IconAlert width={20} height={20} style={{ color: 'var(--brick)' }} />
          <h3 id="confirm-title" style={{ margin: 0 }}>{title}</h3>
        </div>
        <p>{message}</p>
        <div className="modal-actions">
          <button className="btn btn-outline btn-sm" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </button>
          <button
            className={`btn btn-sm ${danger ? 'btn-danger-outline' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
