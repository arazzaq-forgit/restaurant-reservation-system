import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { IconTicket, IconEye, IconEyeOff } from '../components/Icons';

export default function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const pwTooShort = form.password.length > 0 && form.password.length < 6;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(form.name, form.email, form.password);
      toast.success(`Account created — welcome, ${user.name.split(' ')[0]}`);
      navigate('/my-reservations');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell fade-in">
      <div className="auth-visual">
        <IconTicket width={30} height={30} />
        <h1>Reserve your table in under a minute.</h1>
        <p>Create an account to check live availability, pick your table, and manage every booking from one place.</p>
        <div className="mini-ticket">Instant confirmation<br />Cancel anytime</div>
      </div>
      <div className="auth-form-side">
        <div className="auth-card">
          <h2>Create an account</h2>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Name</label>
            <input
              id="name"
              required
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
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
                minLength={6}
                autoComplete="new-password"
                aria-invalid={pwTooShort}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button type="button" className="pw-toggle" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'}>
                {showPw ? <IconEyeOff width={16} height={16} /> : <IconEye width={16} height={16} />}
              </button>
            </div>
            {pwTooShort ? (
              <span className="field-error">Use at least 6 characters.</span>
            ) : (
              <span className="field-hint">At least 6 characters.</span>
            )}
            <button className="btn btn-primary btn-block" type="submit" disabled={loading} style={{ marginTop: '1rem' }}>
              {loading ? 'Creating account…' : 'Register'}
            </button>
          </form>
          <p className="auth-alt">
            Already have an account? <Link to="/login">Login</Link>
          </p>
          <p className="auth-hint">
            New registrations are always created as customers. Admin accounts
            are provisioned separately (see README).
          </p>
        </div>
      </div>
    </div>
  );
}
