import { useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import Skeleton from '../components/Skeleton';
import FloorPlan from '../components/FloorPlan';
import { IconTable, IconTrash, IconPlus } from '../components/Icons';

export default function AdminTables() {
  const toast = useToast();
  const [tables, setTables] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [newTable, setNewTable] = useState({ tableNumber: '', capacity: '' });
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [view, setView] = useState('floor');
  const [focusedId, setFocusedId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/tables', { params: { includeInactive: 'true' } });
      setTables(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tables');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => ({
    total: tables.length,
    active: tables.filter((t) => t.isActive).length,
    seats: tables.filter((t) => t.isActive).reduce((s, t) => s + t.capacity, 0),
  }), [tables]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/tables', {
        tableNumber: Number(newTable.tableNumber),
        capacity: Number(newTable.capacity),
      });
      toast.success(`Table ${newTable.tableNumber} added`);
      setNewTable({ tableNumber: '', capacity: '' });
      await load();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create table';
      setError(msg);
      toast.error(msg);
    }
  };

  const toggleActive = async (t) => {
    setBusyId(t._id);
    try {
      await api.put(`/tables/${t._id}`, { isActive: !t.isActive });
      toast.success(`Table ${t.tableNumber} ${t.isActive ? 'deactivated' : 'activated'}`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update table');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setBusyId(pendingDelete._id);
    try {
      await api.delete(`/tables/${pendingDelete._id}`);
      toast.success(`Table ${pendingDelete.tableNumber} deleted`);
      setPendingDelete(null);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete table');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page fade-in">
      <div className="page-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <span className="eyebrow">Floor plan</span>
          <h2>Manage Tables</h2>
          <p>Add tables, retire ones under maintenance, or remove them entirely.</p>
        </div>
        <div className="view-toggle">
          <button className={view === 'floor' ? 'active' : ''} onClick={() => setView('floor')}>Floor plan</button>
          <button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}>List</button>
        </div>
      </div>

      <div className="stat-row">
        <div className="stat-card accent"><div className="stat-value">{stats.active}</div><div className="stat-label">Active tables</div></div>
        <div className="stat-card"><div className="stat-value">{stats.seats}</div><div className="stat-label">Total seats (active)</div></div>
        <div className="stat-card"><div className="stat-value">{stats.total}</div><div className="stat-label">Tables on record</div></div>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      <form className="card form-card inline-form" onSubmit={handleCreate}>
        <div>
          <label>Table number</label>
          <input
            type="number"
            required
            value={newTable.tableNumber}
            onChange={(e) => setNewTable({ ...newTable, tableNumber: e.target.value })}
          />
        </div>
        <div>
          <label>Capacity</label>
          <input
            type="number"
            min={1}
            required
            value={newTable.capacity}
            onChange={(e) => setNewTable({ ...newTable, capacity: e.target.value })}
          />
        </div>
        <button className="btn btn-primary" type="submit" style={{ marginTop: 0 }}>
          <IconPlus width={14} height={14} /> Add table
        </button>
      </form>

      {loading ? (
        <Skeleton rows={4} />
      ) : tables.length === 0 ? (
        <EmptyState icon={<IconTable width={30} height={30} />} title="No tables yet" message="Add your first table above to start taking reservations." />
      ) : view === 'floor' ? (
        <>
          <div className="card" style={{ marginBottom: focusedId ? '1rem' : 0 }}>
            <FloorPlan tables={tables} onSelect={(t) => setFocusedId(t._id === focusedId ? null : t._id)} selectedId={focusedId} />
          </div>
          {focusedId && (() => {
            const t = tables.find((x) => x._id === focusedId);
            if (!t) return null;
            return (
              <div className="card fade-in" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <strong>Table №{String(t.tableNumber).padStart(2, '0')}</strong>
                  <span className="muted" style={{ marginLeft: '0.6rem' }}>{t.capacity} seats · {t.isActive ? 'active' : 'inactive'}</span>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => toggleActive(t)} disabled={busyId === t._id}>
                    {t.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button className="btn btn-danger-outline btn-sm btn-icon" onClick={() => setPendingDelete(t)} disabled={busyId === t._id} aria-label="Delete table">
                    <IconTrash width={14} height={14} />
                  </button>
                </div>
              </div>
            );
          })()}
        </>
      ) : (
        <div className="table-grid">
          {tables.map((t) => (
            <div key={t._id} className={`table-pick ${t.isActive ? '' : 'auto'}`} style={{ cursor: 'default' }}>
              <div className="t-number">Table №{String(t.tableNumber).padStart(2, '0')}</div>
              <div className="t-seats" style={{ marginBottom: '0.5rem' }}>
                {Array.from({ length: t.capacity }).map((_, i) => <span className="seat-dot" key={i} />)}
              </div>
              <span className={`status status-${t.isActive ? 'confirmed' : 'cancelled'}`}>
                {t.isActive ? 'active' : 'inactive'}
              </span>
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.75rem' }}>
                <button className="btn btn-outline btn-sm" onClick={() => toggleActive(t)} disabled={busyId === t._id}>
                  {t.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button className="btn btn-danger-outline btn-sm btn-icon" onClick={() => setPendingDelete(t)} disabled={busyId === t._id} aria-label="Delete table">
                  <IconTrash width={14} height={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        open={!!pendingDelete}
        title="Delete this table?"
        message={pendingDelete ? `Table ${pendingDelete.tableNumber} will be permanently removed. This cannot be undone.` : ''}
        confirmLabel="Delete table"
        cancelLabel="Keep table"
        busy={!!busyId}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
