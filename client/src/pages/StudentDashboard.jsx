import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { OutputBadge, StatusBadge } from '../components/Badges.jsx';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { niceDate, timeOf } from '../utils/format.js';

// Opens today's record for a class: creates it, or opens the existing one
export async function startRecord(navigate, classroomId, expNo, title) {
  try {
    const { record } = await api('/records', { method: 'POST', body: { classroom: classroomId, expNo, title } });
    navigate(`/records/${record._id}`);
  } catch (err) {
    if (err.status !== 409) throw err;
    const { records } = await api(`/records/mine?classroom=${classroomId}`);
    const existing = records.find((r) => !expNo || r.expNo === Number(expNo));
    if (existing) navigate(`/records/${existing._id}`);
    else throw err;
  }
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState(null);
  const [records, setRecords] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [showJoin, setShowJoin] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    const [c, r] = await Promise.all([api('/classrooms'), api('/records/mine')]);
    setClasses(c.classrooms);
    setRecords(r.records);
  }

  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);

  async function join(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/classrooms/join', { method: 'POST', body: { joinCode } });
      setJoinCode('');
      setShowJoin(false);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const live = classes?.find((c) => c.liveSession);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <Layout>
      <header className="page-header">
        <div>
          <h1>
            {greeting}, {user.name.split(' ')[0]}
          </h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
        </div>
        <button type="button" className="btn" onClick={() => setShowJoin(!showJoin)}>
          + Join a class
        </button>
      </header>

      {classes !== null && !error && (
        <section className="grid-4" aria-label="Dashboard overview">
          {[['Joined classes', classes.length], ['Total records', records.length], ['Approved records', records.filter(r => r.status === 'approved').length], ['Awaiting review', records.filter(r => r.status === 'submitted').length]].map(([label, value]) => (
            <div className="card dashboard-stat" key={label}>
              <div className="muted">{label}</div>
              <div className="stat-value">{value}</div>
            </div>
          ))}
        </section>
      )}

      {error && <div className="error" role="alert">{error}</div>}

      {showJoin && (
        <form className="card row" onSubmit={join}>
          <div className="field" style={{ flex: '1 1 220px' }}>
            <label htmlFor="joinCode">Class join code (from your teacher)</label>
            <input id="joinCode" className="input mono" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="DSLCSA" required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-end' }}>
            Join class
          </button>
        </form>
      )}

      {live && (
        <section className="banner">
          <div className="stack" style={{ gap: 8 }}>
            <span className="badge green round" style={{ alignSelf: 'flex-start' }}>
              Lab session open · till {timeOf(live.liveSession.endsAt)}
            </span>
            <h2 style={{ fontSize: 22, fontWeight: 700 }}>
              {live.name} — Experiment {live.liveSession.expNo}
            </h2>
            <p>
              {live.liveSession.title || 'Today’s experiment'} · {live.teacherName} · {live.section}
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => startRecord(navigate, live.id, live.liveSession.expNo, live.liveSession.title).catch((e) => setError(e.message))}
          >
            Start today's record
          </button>
        </section>
      )}

      <section className="stack">
        <h2>My lab classes</h2>
        {classes === null ? (
          <p className="muted">Loading…</p>
        ) : classes.length === 0 ? (
          <div className="card empty">You haven't joined any class yet. Ask your teacher for the join code.</div>
        ) : (
          <div className="grid-3">
            {classes.map((c) => (
              <Link key={c.id} to={`/classes/${c.id}`} className="card stack" style={{ color: 'inherit', gap: 12 }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="eyebrow" style={{ fontSize: 12 }}>{c.subjectCode}</span>
                  <span className="small muted">{c.section}</span>
                </div>
                <h3>{c.name}</h3>
                <div className="progress">
                  <div style={{ width: `${c.records ? Math.round((c.approved / c.records) * 100) : 0}%` }} />
                </div>
                <span className="small" style={{ color: 'var(--text-2)' }}>
                  {c.approved} of {c.records} records approved
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="card flush">
        <div className="card-head">
          <h2>Recent records (day-wise)</h2>
        </div>
        {records.length === 0 ? (
          <div className="empty">No records yet.</div>
        ) : (
          <table className="table" style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Experiment</th>
                <th>Class</th>
                <th>Output</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {records.slice(0, 10).map((r) => (
                <tr key={r._id}>
                  <td className="muted">{niceDate(r.labDate, { day: '2-digit', month: 'short' })}</td>
                  <td>
                    <Link to={`/records/${r._id}`} style={{ fontWeight: 500, color: 'var(--ink)' }}>
                      Exp {r.expNo} · {r.title || 'Untitled'}
                    </Link>
                  </td>
                  <td className="muted">{r.classroom?.name}</td>
                  <td><OutputBadge source={r.outputSource} /></td>
                  <td><StatusBadge status={r.status} marks={r.marks} maxMarks={r.maxMarks} studentView /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Layout>
  );
}
