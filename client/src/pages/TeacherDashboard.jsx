import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [classes, setClasses] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name: '', subjectCode: '', section: '', academicYear: '2026-27' });
  const [error, setError] = useState('');

  const load = () => api('/classrooms').then((d) => setClasses(d.classrooms));

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  async function create(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/classrooms', { method: 'POST', body: form });
      setShowNew(false);
      setForm({ name: '', subjectCode: '', section: '', academicYear: form.academicYear });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <Layout>
      <header className="page-header">
        <div>
          <h1>My lab classes</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>Welcome, {user.name}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowNew(!showNew)}>
          + New class
        </button>
      </header>

      {classes !== null && !error && (
        <section className="grid-4" aria-label="Dashboard overview">
          {[['Lab classes', classes.length], ['Student enrolments', classes.reduce((n,c) => n + (Number(c.studentCount) || 0), 0)], ['Pending reviews', classes.reduce((n,c) => n + (Number(c.toReview) || 0), 0)], ['Active sessions', classes.filter(c => c.liveSession).length]].map(([label, value]) => (
            <div className="card dashboard-stat" key={label}>
              <div className="muted">{label}</div>
              <div className="stat-value">{value}</div>
            </div>
          ))}
        </section>
      )}

      {error && <div className="error" role="alert">{error}</div>}

      {showNew && (
        <form className="card" onSubmit={create} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, alignItems: 'end' }}>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="name">Lab name</label>
            <input id="name" className="input" value={form.name} onChange={set('name')} placeholder="Data Structures Lab" required />
          </div>
          <div className="field">
            <label htmlFor="subjectCode">Subject code</label>
            <input id="subjectCode" className="input" value={form.subjectCode} onChange={set('subjectCode')} placeholder="BCS304L" />
          </div>
          <div className="field">
            <label htmlFor="section">Section</label>
            <input id="section" className="input" value={form.section} onChange={set('section')} placeholder="CSE-A" />
          </div>
          <div className="field">
            <label htmlFor="academicYear">Academic year</label>
            <input id="academicYear" className="input" value={form.academicYear} onChange={set('academicYear')} />
          </div>
          <button type="submit" className="btn btn-primary">
            Create class
          </button>
        </form>
      )}

      {classes === null ? (
        <p className="muted">Loading…</p>
      ) : classes.length === 0 ? (
        <div className="card empty">No classes yet. Create one and share its join code with your students.</div>
      ) : (
        <div className="grid-3">
          {classes.map((c) => (
            <Link key={c.id} to={`/classes/${c.id}`} className="card stack" style={{ color: 'inherit', gap: 10 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span className="eyebrow" style={{ fontSize: 12 }}>{c.subjectCode}</span>
                <span className="small muted">{c.section}</span>
              </div>
              <h3>{c.name}</h3>
              <span className="small muted">
                {c.studentCount} students · Join code <span className="mono" style={{ color: 'var(--ink)' }}>{c.joinCode}</span>
              </span>
              <div className="row" style={{ gap: 8 }}>
                {c.toReview > 0 ? <span className="badge indigo">{c.toReview} to review</span> : <span className="badge gray">All reviewed</span>}
                {c.liveSession && <span className="badge green">Session live</span>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
