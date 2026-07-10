import { Link } from 'react-router-dom';
import { IconCalendar, IconShieldCheck, IconTable } from '../components/Icons';

export default function Landing() {
  return (
    <div className="page fade-in">
      <section className="hero">
        <div>
          <span className="eyebrow">Restaurant reservations</span>
          <h1>Book the table. Skip the double-booking.</h1>
          <p className="lede">
            A straightforward reservation ledger for your restaurant — guests
            check availability and book in seconds, while your team keeps a
            live, conflict-free view of every table, every service.
          </p>
          <div className="hero-actions">
            <Link to="/register"><button className="btn btn-primary">Reserve a table</button></Link>
            <Link to="/login"><button className="btn btn-outline">I have an account</button></Link>
          </div>
        </div>

        <div className="hero-ticket">
          <span className="t-eyebrow">Reservation confirmed</span>
          <h3>Table for four</h3>
          <div className="hero-ticket-row"><span>Date</span><span>Fri, Jul 10</span></div>
          <div className="hero-ticket-row"><span>Time</span><span>19:30–21:00</span></div>
          <div className="hero-ticket-row"><span>Table</span><span>№ 05</span></div>
          <span className="status status-confirmed hero-ticket-status">Confirmed</span>
        </div>
      </section>

      <section className="feature-strip">
        <div className="feature">
          <IconCalendar />
          <h3>Real-time availability</h3>
          <p>See which tables are open for any date, time slot and party size before you commit.</p>
        </div>
        <div className="feature">
          <IconShieldCheck />
          <h3>No double-bookings</h3>
          <p>Every table + date + time slot is locked at the database level, so two guests can never claim the same seat.</p>
        </div>
        <div className="feature">
          <IconTable />
          <h3>Full front-of-house control</h3>
          <p>Admins see every reservation, adjust or cancel any booking, and manage the floor plan in one place.</p>
        </div>
      </section>
    </div>
  );
}
