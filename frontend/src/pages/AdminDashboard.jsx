import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import Skeleton from '../components/Skeleton';
import TimeSlotPicker from '../components/TimeSlotPicker';
import { todayStr } from '../constants';
import { IconCalendar, IconEdit, IconTrash, IconCheck } from '../components/Icons';

export default function AdminDashboard() {
  const toast = useToast();
  const [reservations, setReservations] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ date: '', timeSlot: '', guests: 1 });
  const [busyId, setBusyId] = useState(null);
  const [pendingCancel, setPendingCancel] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (dateFilter) params.date = dateFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/admin/reservations', { params });
      setReservations(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reservations');
    } finally {
      setLoading(false);
    }
  }, [dateFilter, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const today = todayStr();
    const confirmedAll = reservations.filter((r) => r.status === 'confirmed');
    return {
      total: reservations.length,
      confirmed: confirmedAll.length,
      today: confirmedAll.filter((r) => r.date === today).length,
      guests: confirmedAll.reduce((sum, r) => sum + r.guests, 0),
    };
  }, [reservations]);

  const startEdit = (r) => {
    setEditingId(r._id);
    setEditForm({ date: r.date, timeSlot: r.timeSlot, guests: r.guests });
  };

  const saveEdit = async (id) => {
    setBusyId(id);
    try {
      await api.put(`/admin/reservations/${id}`, {
        date: editForm.date,
        timeSlot: editForm.timeSlot,
        guests: Number(editForm.guests),
      });
      toast.success('Reservation updated');
      setEditingId(null);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update reservation');
    } finally {
      setBusyId(null);
    }
  };

  const confirmCancel = async () => {
    if (!pendingCancel) return;
    setBusyId(pendingCancel._id);
    try {
      await api.delete(`/admin/reservations/${pendingCancel._id}`);
      toast.success('Reservation cancelled');
      setPendingCancel(null);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel reservation');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page fade-in">
      <div className="page-head">
        <span className="eyebrow">Front of house</span>
        <h2>All Reservations</h2>
        <p>Every booking across the restaurant, filterable by date and status.</p>
      </div>

      <div className="stat-row">
        <div className="stat-card accent">
          <div className="stat-value">{stats.today}</div>
          <div className="stat-label">Confirmed today</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.confirmed}</div>
          <div className="stat-label">Confirmed (filtered)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.guests}</div>
          <div className="stat-label">Guests (filtered)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total records shown</div>
        </div>
      </div>

      <div className="filters card">
        <div>
          <label>Filter by date</label>
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        </div>
        <div>
          <label>Filter by status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        {(dateFilter || statusFilter) && (
          <button className="btn btn-outline btn-sm" onClick={() => { setDateFilter(''); setStatusFilter(''); }}>
            Clear filters
          </button>
        )}
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {loading ? (
        <Skeleton rows={5} />
      ) : reservations.length === 0 ? (
        <EmptyState
          icon={<IconCalendar width={32} height={32} />}
          title="No reservations match these filters"
          message="Try clearing the date or status filter to see the full ledger."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Date</th>
                <th>Time slot</th>
                <th>Table</th>
                <th>Guests</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r._id}>
                  <td>{r.user?.name}<br /><span className="muted">{r.user?.email}</span></td>
                  {editingId === r._id ? (
                    <>
                      <td>
                        <input
                          type="date"
                          value={editForm.date}
                          onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                        />
                      </td>
                      <td style={{ minWidth: 260 }}>
                        <TimeSlotPicker value={editForm.timeSlot} onChange={(v) => setEditForm({ ...editForm, timeSlot: v })} />
                      </td>
                      <td className="mono">№{String(r.table?.tableNumber).padStart(2, '0')}</td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          style={{ width: '4.5rem' }}
                          value={editForm.guests}
                          onChange={(e) => setEditForm({ ...editForm, guests: e.target.value })}
                        />
                      </td>
                      <td><span className={`status status-${r.status}`}>{r.status}</span></td>
                      <td>
                        <button className="btn btn-primary btn-sm" onClick={() => saveEdit(r._id)} disabled={busyId === r._id}>
                          <IconCheck width={13} height={13} /> Save
                        </button>
                        <button className="btn btn-outline btn-sm" onClick={() => setEditingId(null)} style={{ marginLeft: '0.4rem' }}>
                          Cancel
                        </button>
                      </td>
                    </>
                  ) : (
                    <>
                      <td className="mono">{r.date}</td>
                      <td className="mono">{r.timeSlot}</td>
                      <td className="mono">№{String(r.table?.tableNumber).padStart(2, '0')} <span className="muted">(seats {r.table?.capacity})</span></td>
                      <td>{r.guests}</td>
                      <td><span className={`status status-${r.status}`}>{r.status}</span></td>
                      <td>
                        {r.status === 'confirmed' && (
                          <>
                            <button className="btn btn-outline btn-sm btn-icon" onClick={() => startEdit(r)} aria-label="Edit reservation">
                              <IconEdit width={14} height={14} />
                            </button>
                            <button
                              className="btn btn-danger-outline btn-sm btn-icon"
                              onClick={() => setPendingCancel(r)}
                              disabled={busyId === r._id}
                              aria-label="Cancel reservation"
                              style={{ marginLeft: '0.4rem' }}
                            >
                              <IconTrash width={14} height={14} />
                            </button>
                          </>
                        )}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={!!pendingCancel}
        title="Cancel this reservation?"
        message={pendingCancel ? `This will cancel ${pendingCancel.user?.name}'s booking for ${pendingCancel.date} at ${pendingCancel.timeSlot}.` : ''}
        confirmLabel="Cancel reservation"
        cancelLabel="Never mind"
        busy={!!busyId}
        onConfirm={confirmCancel}
        onCancel={() => setPendingCancel(null)}
      />
    </div>
  );
}
