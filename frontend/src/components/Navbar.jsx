import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconTicket, IconCalendar, IconTable, IconMenu, IconX } from './Icons';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className={`navbar ${user?.role === 'admin' ? 'navbar-admin' : ''}`}>
      <div className="navbar-brand">
        <Link to="/" onClick={() => setOpen(false)}>
          <span className="brand-mark"><IconTicket width={16} height={16} /></span>
          The Ledger
        </Link>
        {user?.role === 'admin' && <span className="admin-badge">ADMIN</span>}
      </div>

      <button className="navbar-toggle" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
        {open ? <IconX /> : <IconMenu />}
      </button>

      <div className={`navbar-links ${open ? 'open' : ''}`}>
        {user ? (
          <>
            {user.role === 'customer' && (
              <>
                <Link to="/reserve" className={isActive('/reserve') ? 'active' : ''} onClick={() => setOpen(false)}>
                  <IconCalendar width={15} height={15} /> New Reservation
                </Link>
                <Link to="/my-reservations" className={isActive('/my-reservations') ? 'active' : ''} onClick={() => setOpen(false)}>
                  <IconTicket width={15} height={15} /> My Reservations
                </Link>
              </>
            )}
            {user.role === 'admin' && (
              <>
                <Link to="/admin" className={isActive('/admin') ? 'active' : ''} onClick={() => setOpen(false)}>
                  <IconCalendar width={15} height={15} /> All Reservations
                </Link>
                <Link to="/admin/tables" className={isActive('/admin/tables') ? 'active' : ''} onClick={() => setOpen(false)}>
                  <IconTable width={15} height={15} /> Manage Tables
                </Link>
              </>
            )}
            <span className="navbar-user">Hi, {user.name.split(' ')[0]}</span>
            <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login" onClick={() => setOpen(false)}>Login</Link>
            <Link to="/register" onClick={() => setOpen(false)}>
              <button className="btn btn-secondary btn-sm" style={{ marginTop: 0 }}>Get started</button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
