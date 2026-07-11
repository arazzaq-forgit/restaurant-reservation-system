import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useToast } from '../context/ToastContext';
import { TIME_SLOTS, todayStr } from '../constants';
import GuestStepper from '../components/GuestStepper';
import TimeSlotPicker from '../components/TimeSlotPicker';
import AssistantWidget from '../components/AssistantWidget';
import { IconCalendar, IconCheck } from '../components/Icons';

export default function NewReservation() {
  const toast = useToast();
  const [date, setDate] = useState(todayStr());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [guests, setGuests] = useState(2);
  const [availableTables, setAvailableTables] = useState(null);
  const [selectedTable, setSelectedTable] = useState('');
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState(null);
  const [checking, setChecking] = useState(false);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    setAvailableTables(null);
    setSelectedTable('');
    setConfirmed(null);
  }, [date, timeSlot, guests]);

  const checkAvailability = async () => {
    setError('');
    setChecking(true);
    try {
      const res = await api.get('/reservations/availability', {
        params: { date, timeSlot, guests },
      });
      setAvailableTables(res.data.data);
      if (res.data.data.length === 0) {
        toast.error('No tables free for that slot — try another time.');
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to check availability';
      setError(msg);
      toast.error(msg);
    } finally {
      setChecking(false);
    }
  };

  const handleBook = async () => {
    setError('');
    setBooking(true);
    try {
      const res = await api.post('/reservations', {
        date,
        timeSlot,
        guests: Number(guests),
        tableId: selectedTable || undefined,
      });
      setConfirmed(res.data.data);
      setAvailableTables(null);
      setSelectedTable('');
      toast.success('Reservation confirmed');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create reservation';
      setError(msg);
      toast.error(msg);
    } finally {
      setBooking(false);
    }
  };

  const startOver = () => {
    setConfirmed(null);
  };

  const applyAssistantParsed = (parsed) => {
    if (parsed.date) setDate(parsed.date);
    if (parsed.timeSlot) setTimeSlot(parsed.timeSlot);
    if (parsed.guests) setGuests(parsed.guests);
    toast.info('Filled in from your request — check availability when ready.');
  };

  return (
    <div className="page fade-in">
      <div className="page-head">
        <span className="eyebrow">Book a table</span>
        <h2>New Reservation</h2>
        <p>Pick a date, time and party size, then confirm a table.</p>
      </div>

      {confirmed ? (
        <div className="fade-in" style={{ maxWidth: 380 }}>
          <div className="ticket">
            <div className="ticket-main">
              <span className="t-eyebrow eyebrow" style={{ marginBottom: 4 }}>Reservation confirmed</span>
              <div className="t-date">{confirmed.date}</div>
              <div className="t-slot">{confirmed.timeSlot}</div>
              <div className="ticket-meta">
                <div><span>Guests</span><strong>{confirmed.guests}</strong></div>
                <div><span>Status</span><strong style={{ textTransform: 'capitalize' }}>{confirmed.status}</strong></div>
              </div>
            </div>
            <div className="ticket-stub">
              <span className="t-table-label">Table</span>
              <span className="t-table-num">№{String(confirmed.table.tableNumber).padStart(2, '0')}</span>
              <IconCheck width={16} height={16} style={{ color: 'var(--sage)' }} />
            </div>
          </div>
          <button className="btn btn-outline" style={{ marginTop: '1rem' }} onClick={startOver}>
            Book another table
          </button>
        </div>
      ) : (
        <>
          <AssistantWidget onParsed={applyAssistantParsed} />
          <div className="card form-card">
          <label htmlFor="date">Date</label>
          <input
            id="date"
            type="date"
            min={todayStr()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <label>Time slot</label>
          <TimeSlotPicker value={timeSlot} onChange={setTimeSlot} />

          <label>Number of guests</label>
          <GuestStepper value={guests} onChange={setGuests} />

          <button className="btn btn-secondary" onClick={checkAvailability} disabled={checking} style={{ marginTop: '1.25rem' }}>
            <IconCalendar width={15} height={15} />
            {checking ? 'Checking…' : 'Check availability'}
          </button>

          {error && <div className="alert alert-error" role="alert">{error}</div>}

          {availableTables && (
            <div className="availability-block fade-in">
              {availableTables.length === 0 ? (
                <p className="muted" style={{ marginTop: '1rem' }}>
                  No tables available for that date, time and party size. Try a different slot or date.
                </p>
              ) : (
                <>
                  <p className="muted" style={{ marginTop: '1rem' }}>
                    {availableTables.length} table{availableTables.length > 1 ? 's' : ''} available — pick one, or let us auto-assign the best fit.
                  </p>
                  <div className="table-grid">
                    <button
                      type="button"
                      className={`table-pick auto ${selectedTable === '' ? 'active' : ''}`}
                      onClick={() => setSelectedTable('')}
                    >
                      <div className="t-number">Auto-assign</div>
                      <div className="muted" style={{ fontSize: '0.78rem', marginTop: 4 }}>Best fit for {guests} guest{guests > 1 ? 's' : ''}</div>
                    </button>
                    {availableTables.map((t) => (
                      <button
                        type="button"
                        key={t._id}
                        className={`table-pick ${selectedTable === t._id ? 'active' : ''}`}
                        onClick={() => setSelectedTable(t._id)}
                      >
                        <div className="t-number">Table №{String(t.tableNumber).padStart(2, '0')}</div>
                        <div className="t-seats" aria-label={`Seats ${t.capacity}`}>
                          {Array.from({ length: t.capacity }).map((_, i) => (
                            <span className="seat-dot" key={i} />
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                  <button className="btn btn-primary btn-block" onClick={handleBook} disabled={booking}>
                    {booking ? 'Booking…' : 'Confirm reservation'}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        </>
      )}
    </div>
  );
}
