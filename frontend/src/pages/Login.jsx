import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { IconTicket, IconEye, IconEyeOff } from '../components/Icons';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(user.role === 'admin' ? '/admin' : '/my-reservations');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Check your email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell fade-in">
      <div className="auth-visual">
        <IconTicket width={30} height={30} />
        <h1>Welcome back to the ledger.</h1>
        <p>Sign in to check your upcoming reservations, or book a new table in a couple of taps.</p>
        <div className="mini-ticket">jane@example.com<br />№ 05 · Fri 7:30pm · Party of 4</div>
      </div>
      <div className="auth-form-side">
        <div className="auth-card">
          <h2>Login</h2>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <label htmlFor="password">Password</label>
            <div className="pw-row">
              <input
                id="password"
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button type="button" className="pw-toggle" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                {showPw ? <IconEyeOff width={16} height={16} /> : <IconEye width={16} height={16} />}
              </button>
            </div>
            <button className="btn btn-primary btn-block" type="submit" disabled={loading} style={{ marginTop: '1.25rem' }}>
              {loading ? 'Logging in…' : 'Login'}
            </button>
          </form>
          <p className="auth-alt">
            No account? <Link to="/register">Register here</Link>
          </p>
          <p className="auth-hint">
            Demo admin: admin@restaurant.com / admin123<br />
            Demo customer: jane@example.com / password123
          </p>
        </div>
      </div>
    </div>
  );
}
