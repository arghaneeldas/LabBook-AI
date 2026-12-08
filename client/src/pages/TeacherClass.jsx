import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { api, downloadFromApi } from '../api.js';
import { fileSafe, niceDate, timeOf } from '../utils/format.js';

export default function TeacherClass() {
  const { id } = useParams();
  const [classroom, setClassroom] = useState(null);
  const [days, setDays] = useState([]);
  const [stats, setStats] = useState(null);
  const [session, setSession] = useState(null);
  const [newSession, setNewSession] = useState({ expNo: '', title: '', durationMinutes: 180 });
  const [showStudents, setShowStudents] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [c, d, s] = await Promise.all([api(`/classrooms/${id}`), api(`/classrooms/${id}/days`), api(`/classrooms/${id}/session`)]);
    setClassroom(c.classroom);
    setDays(d.days);
    setStats(d.stats);
    setSession(s.session);
    const lastExp = Math.max(0, ...d.days.flatMap((day) => day.experiments.map((e) => e.expNo)));
    setNewSession((n) => (n.expNo ? n : { ...n, expNo: String(lastExp + 1) }));
  }, [id]);

  useEffect(() => {
    load().catch((e) => setError(e.message));
    const t = setInterval(() => load().catch(() => {}), 30000); // refresh every 30 s during lab
    return () => clearInterval(t);
  }, [load]);

  async function startSession(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await api(`/classrooms/${id}/session`, { method: 'POST', body: newSession });
      setSession(d.session);
      setNewSession({ expNo: '', title: '', durationMinutes: 180 });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function endSession() {
    setError('');
    try {
      await api(`/classrooms/${id}/session/end`, { method: 'POST' });
      setSession(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function exportMarks() {
    try {
      await downloadFromApi(`/classrooms/${id}/marks.csv`, `${fileSafe(classroom.subjectCode || classroom.name)}_marks.csv`);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!classroom) return <Layout>{error ? <div className="error">{error}</div> : <p className="muted">Loading…</p>}</Layout>;

  return (
    <Layout>
      <header className="page-header">
        <div>
          <p className="eyebrow" style={{ margin: '0 0 4px' }}>
            {[classroom.subjectCode, classroom.section, classroom.academicYear].filter(Boolean).join(' · ')}
          </p>
          <h1>{classroom.name}</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            {classroom.studentCount} students · Join code <span className="mono" style={{ color: 'var(--ink)', fontWeight: 500 }}>{classroom.joinCode}</span>
          </p>
        </div>
        <div className="row">
          <button type="button" className="btn" onClick={() => setShowStudents(!showStudents)}>
            {showStudents ? 'Hide students' : 'Students'}
          </button>
          <button type="button" className="btn" onClick={exportMarks}>
            Export marks (Excel)
          </button>
        </div>
      </header>

      {error && <div className="error" role="alert">{error}</div>}

      {session ? (
        <section className="card row" style={{ justifyContent: 'space-between', borderColor: '#c7d2fe' }}>
          <div className="stack" style={{ gap: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#166534' }}>● Lab session live · closes {timeOf(session.endsAt)}</span>
            <span style={{ fontSize: 15, fontWeight: 600 }}>
              Today · Exp {session.expNo}
              {session.title ? ` — ${session.title}` : ''}
            </span>
            <span className="small muted">Show this code on the board. Students enter it when they submit.</span>
          </div>
          <div className="row">
            <span className="session-code">{session.code}</span>
            <button type="button" className="btn btn-danger" onClick={endSession}>
              End session
            </button>
          </div>
        </section>
      ) : (
        <form className="card row" onSubmit={startSession} style={{ alignItems: 'flex-end' }}>
          <div className="field" style={{ width: 120 }}>
            <label htmlFor="sExp">Experiment no.</label>
            <input id="sExp" type="number" min="1" className="input" value={newSession.expNo} onChange={(e) => setNewSession({ ...newSession, expNo: e.target.value })} required />
          </div>
          <div className="field" style={{ flex: '1 1 260px' }}>
            <label htmlFor="sTitle">Experiment title</label>
            <input id="sTitle" className="input" value={newSession.title} onChange={(e) => setNewSession({ ...newSession, title: e.target.value })} placeholder="Implement a queue using a circular array" />
          </div>
          <div className="field" style={{ width: 150 }}>
            <label htmlFor="sDur">Duration</label>
            <select id="sDur" className="select" value={newSession.durationMinutes} onChange={(e) => setNewSession({ ...newSession, durationMinutes: Number(e.target.value) })}>
              <option value={120}>2 hours</option>
              <option value={180}>3 hours</option>
              <option value={240}>4 hours</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">
            Start lab session
          </button>
        </form>
      )}

      {stats && (
        <section className="grid-4">
          <div className="card">
            <div className="muted small">Submitted today</div>
            <div className="stat-value">
              {stats.submittedToday} <span style={{ fontSize: 15, color: 'var(--muted)', fontWeight: 500 }}>/ {stats.studentCount}</span>
            </div>
          </div>
          <div className="card">
            <div className="muted small">Waiting for review</div>
            <div className="stat-value">{stats.toReview}</div>
          </div>
          <div className="card">
            <div className="muted small">Verified output</div>
            <div className="stat-value">{stats.verifiedPct}%</div>
          </div>
          <div className="card" style={{ borderColor: stats.flaggedToday ? '#fecaca' : undefined }}>
            <div className="small" style={{ color: stats.flaggedToday ? '#991b1b' : 'var(--muted)' }}>Flagged as similar today</div>
            <div className="stat-value" style={{ color: stats.flaggedToday ? '#991b1b' : undefined }}>{stats.flaggedToday}</div>
          </div>
        </section>
      )}

      {showStudents && (
        <section className="card flush">
          <div className="card-head">
            <h2>Students ({classroom.students.length})</h2>
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>USN</th>
                <th>Name</th>
                <th>Email</th>
              </tr>
            </thead>
            <tbody>
              {classroom.students.map((s) => (
                <tr key={s._id}>
                  <td className="muted">{s.rollNo}</td>
                  <td style={{ fontWeight: 600 }}>{s.name}</td>
                  <td className="muted">{s.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="card flush">
        <div className="card-head">
          <h2>Lab days</h2>
        </div>
        {days.length === 0 ? (
          <div className="empty">No lab days yet. Start a lab session to begin.</div>
        ) : (
          <table className="table" style={{ minWidth: 700 }}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Experiment</th>
                <th>Submitted</th>
                <th>Reviewed</th>
                <th>Flags</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.date}>
                  <td style={{ fontWeight: 600 }}>{niceDate(d.date)}</td>
                  <td>{d.experiments.map((e) => `Exp ${e.expNo}${e.title ? ` · ${e.title}` : ''}`).join(', ')}</td>
                  <td>
                    {d.submitted} / {classroom.studentCount}
                  </td>
                  <td>{d.reviewed}</td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      {d.flagged > 0 && <span className="badge red">{d.flagged} similar</span>}
                      {d.late > 0 && <span className="badge amber">{d.late} late</span>}
                      {!d.flagged && !d.late && <span className="muted">—</span>}
                    </div>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <Link to={`/classes/${id}/days/${d.date}`} style={{ fontWeight: 600 }}>
                      Open day →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Layout>
  );
}
