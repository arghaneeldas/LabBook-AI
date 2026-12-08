import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import { OutputBadge, SessionBadge, StatusBadge } from '../components/Badges.jsx';
import { api } from '../api.js';
import { niceDate, timeOf } from '../utils/format.js';
import { startRecord } from './StudentDashboard.jsx';

export default function StudentClass() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [classroom, setClassroom] = useState(null);
  const [session, setSession] = useState(null);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ expNo: '', title: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api(`/classrooms/${id}`), api(`/classrooms/${id}/session`), api(`/records/mine?classroom=${id}`)])
      .then(([c, s, r]) => {
        setClassroom(c.classroom);
        setSession(s.session);
        setRecords(r.records);
        if (s.session) setForm({ expNo: String(s.session.expNo), title: s.session.title || '' });
      })
      .catch((e) => setError(e.message));
  }, [id]);

  async function onNew(e) {
    e.preventDefault();
    setError('');
    try {
      await startRecord(navigate, id, form.expNo, form.title);
    } catch (err) {
      setError(err.message);
    }
  }

  if (!classroom) {
    return <Layout>{error ? <div className="error">{error}</div> : <p className="muted">Loading…</p>}</Layout>;
  }

  const submitted = records.filter((r) => r.status !== 'draft').length;

  return (
    <Layout>
      <header className="page-header">
        <div>
          <p className="eyebrow" style={{ margin: '0 0 4px' }}>
            {[classroom.subjectCode, classroom.section, classroom.academicYear].filter(Boolean).join(' · ')}
          </p>
          <h1>{classroom.name}</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>Teacher: {classroom.teacherName}</p>
        </div>
        {submitted ? (
          <Link to={`/classes/${id}/book`} className="btn">
            Download full record book
          </Link>
        ) : (
          <span className="small muted">Submit a record to download your record book</span>
        )}
      </header>

      {error && <div className="error" role="alert">{error}</div>}

      {session && (
        <div className="success">
          Lab session open for Experiment {session.expNo} until {timeOf(session.endsAt)}. Your teacher will give you the session code to
          submit.
        </div>
      )}

      <form className="card row" onSubmit={onNew} style={{ alignItems: 'flex-end' }}>
        <div className="field" style={{ width: 140 }}>
          <label htmlFor="expNo">Experiment no.</label>
          <input id="expNo" type="number" min="1" className="input" value={form.expNo} onChange={(e) => setForm({ ...form, expNo: e.target.value })} required />
        </div>
        <div className="field" style={{ flex: '1 1 280px' }}>
          <label htmlFor="title">Title</label>
          <input id="title" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Implement a queue using a circular array" />
        </div>
        <button type="submit" className="btn btn-primary">
          Start / open record
        </button>
      </form>

      <section className="card flush">
        <div className="card-head">
          <h2>My records</h2>
          <span className="muted">{records.length} total</span>
        </div>
        {records.length === 0 ? (
          <div className="empty">No records yet for this class.</div>
        ) : (
          <table className="table" style={{ minWidth: 700 }}>
            <thead>
              <tr>
                <th>Exp</th>
                <th>Date</th>
                <th>Title</th>
                <th>Output</th>
                <th>Session</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r._id}>
                  <td style={{ fontWeight: 600 }}>{r.expNo}</td>
                  <td className="muted">{niceDate(r.labDate)}</td>
                  <td>
                    <Link to={`/records/${r._id}`} style={{ fontWeight: 500, color: 'var(--ink)' }}>
                      {r.title || 'Untitled'}
                    </Link>
                  </td>
                  <td><OutputBadge source={r.outputSource} /></td>
                  <td>{r.status === 'draft' ? <span className="muted">—</span> : <SessionBadge inLab={r.inLab} />}</td>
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
