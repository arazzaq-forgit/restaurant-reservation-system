import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import Skeleton from '../components/Skeleton';
import { IconTicket, IconCheck } from '../components/Icons';

export default function MyReservations() {
  const toast = useToast();
  const [reservations, setReservations] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [pendingCancel, setPendingCancel] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/reservations/my');
      setReservations(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reservations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmCancel = async () => {
    if (!pendingCancel) return;
    setCancelling(true);
    try {
      await api.delete(`/reservations/${pendingCancel._id}`);
      toast.success('Reservation cancelled');
      setPendingCancel(null);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel reservation');
    } finally {
      setCancelling(false);
    }
  };

  const upcoming = reservations.filter((r) => r.status === 'confirmed');
  const past = reservations.filter((r) => r.status === 'cancelled');

  const renderTicket = (r, cancellable) => (
    <div className={`ticket fade-in ${r.status === 'cancelled' ? 'cancelled' : ''}`} key={r._id}>
      <div className="ticket-main">
        <div className="t-date">{r.date}</div>
        <div className="t-slot">{r.timeSlot}</div>
        <div className="ticket-meta">
          <div><span>Guests</span><strong>{r.guests}</strong></div>
          <div><span>Capacity</span><strong>{r.table?.capacity}</strong></div>
        </div>
        {cancellable && (
          <div className="ticket-actions" style={{ padding: '0.85rem 0 0' }}>
            <button className="btn btn-danger-outline btn-sm" onClick={() => setPendingCancel(r)}>
              Cancel
            </button>
          </div>
        )}
      </div>
      <div className="ticket-stub">
        <span className="t-table-label">Table</span>
        <span className="t-table-num">№{String(r.table?.tableNumber).padStart(2, '0')}</span>
        {r.status === 'confirmed' && <IconCheck width={14} height={14} style={{ color: 'var(--sage)' }} />}
      </div>
    </div>
  );

  return (
    <div className="page fade-in">
      <div className="page-head">
        <span className="eyebrow">Your bookings</span>
        <h2>My Reservations</h2>
        <p>Everything you've booked, at a glance.</p>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading ? (
        <Skeleton rows={3} />
      ) : reservations.length === 0 ? (
        <EmptyState
          icon={<IconTicket width={34} height={34} />}
          title="No reservations yet"
          message="Book your first table to see it appear here as a reservation ticket."
          action={<Link to="/reserve"><button className="btn btn-primary">Reserve a table</button></Link>}
        />
      ) : (
        <>
          {upcoming.length > 0 && (
            <div className="ticket-grid">
              {upcoming.map((r) => renderTicket(r, true))}
            </div>
          )}

          {past.length > 0 && (
            <>
              <h3 className="muted" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '2rem' }}>
                Cancelled
              </h3>
              <div className="ticket-grid">
                {past.map((r) => renderTicket(r, false))}
              </div>
            </>
          )}
        </>
      )}

      <ConfirmModal
        open={!!pendingCancel}
        title="Cancel this reservation?"
        message={pendingCancel ? `Table №${String(pendingCancel.table?.tableNumber).padStart(2, '0')} on ${pendingCancel.date} at ${pendingCancel.timeSlot} will be released back into availability.` : ''}
        confirmLabel="Cancel reservation"
        cancelLabel="Keep it"
        busy={cancelling}
        onConfirm={confirmCancel}
        onCancel={() => setPendingCancel(null)}
      />
    </div>
  );
}
