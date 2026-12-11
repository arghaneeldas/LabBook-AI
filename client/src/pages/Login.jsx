import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo } from '../components/Layout.jsx';

export function AuthBrand() {
  return (
    <section className="auth-brand">
      <div className="brand" style={{ color: '#fff', padding: 0, fontSize: 20 }}>
        <Logo size={40} />
        LabBook AI
      </div>
      <h1>Your lab record, written while you code.</h1>
      <p>Write and run programs in the lab, export them as a ready lab record, and submit day-wise for your teacher to review.</p>
      <ul style={{ margin: 0, paddingLeft: 18, color: '#e0e7ff', lineHeight: 2 }}>
        <li>Verified output from real code runs</li>
        <li>One-click PDF / Word in record format</li>
        <li>Day-wise review with copy detection</li>
      </ul>
    </section>
  );
}

export default function Login({ role }) {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user?.role === role) return <Navigate to="/" replace />;

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(identifier.trim(), password, role);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <AuthBrand />
      <div className="auth-form-wrap">
        <form className="auth-form" onSubmit={onSubmit}>
          <div>
            <h1 style={{ fontSize: 26 }}>{role === 'teacher' ? 'Teacher login' : 'Student login'}</h1>
            <p className="muted" style={{ margin: '6px 0 0' }}>Sign in to continue to your lab classes.</p>
          </div>
          {error && <div className="error" role="alert">{error}</div>}
          <div className="field">
            <label htmlFor="identifier">{role === "teacher" ? "College email" : "USN or college email"}</label>
            <input id="identifier" className="input" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder={role === "teacher" ? "College email" : "1AT24CS025"} autoComplete="username" required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
          <Link to="/login">← Choose another portal</Link>
          <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
            New here? <Link to={`/${role}/register`} style={{ fontWeight: 600 }}>Create an account</Link>
          </p>
        </form>
      </div>
    </div>
  );
}