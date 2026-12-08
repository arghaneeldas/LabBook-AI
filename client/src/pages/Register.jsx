import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { AuthBrand } from './Login.jsx';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ role: 'student', name: '', rollNo: '', email: '', department: 'CSE', password: '', teacherCode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const isStudent = form.role === 'student';

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register(form);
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
          <h1 style={{ fontSize: 26 }}>Create your account</h1>
          <div className="segmented" role="group" aria-label="I am a">
            <button type="button" className={isStudent ? 'on' : ''} onClick={() => setForm({ ...form, role: 'student' })}>
              Student
            </button>
            <button type="button" className={!isStudent ? 'on' : ''} onClick={() => setForm({ ...form, role: 'teacher' })}>
              Teacher
            </button>
          </div>
          {error && <div className="error" role="alert">{error}</div>}
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input id="name" className="input" value={form.name} onChange={set('name')} required />
          </div>
          {isStudent && (
            <div className="field">
              <label htmlFor="rollNo">USN</label>
              <input id="rollNo" className="input" value={form.rollNo} onChange={set('rollNo')} placeholder="1AT24CS025" required />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">College email</label>
            <input id="email" type="email" className="input" value={form.email} onChange={set('email')} required />
          </div>
          <div className="field">
            <label htmlFor="department">Department</label>
            <input id="department" className="input" value={form.department} onChange={set('department')} />
          </div>
          <div className="field">
            <label htmlFor="password">Password (min 6 characters)</label>
            <input id="password" type="password" className="input" value={form.password} onChange={set('password')} minLength={6} required />
          </div>
          {!isStudent && (
            <div className="field">
              <label htmlFor="teacherCode">Teacher invite code</label>
              <input id="teacherCode" className="input" value={form.teacherCode} onChange={set('teacherCode')} required />
              <span className="small muted">Ask your admin / HOD for this code.</span>
            </div>
          )}
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Creating…' : 'Create account'}
          </button>
          <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
            Already have an account? <Link to="/login" style={{ fontWeight: 600 }}>Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
