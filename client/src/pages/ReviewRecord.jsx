import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { StatusBadge } from '../components/Badges.jsx';
import { dateTimeOf, languageLabel, niceDate } from '../utils/format.js';

function Check({ ok, warn, children }) {
  const color = ok ? '#166534' : warn ? '#b45309' : '#b91c1c';
  return (
    <div style={{ display: 'flex', gap: 10, fontSize: 14, lineHeight: 1.5 }}>
      <span style={{ color, fontWeight: 700, width: 14, flex: 'none' }}>{ok ? '✓' : '!'}</span>
      <span>{children}</span>
    </div>
  );
}

export default function ReviewRecord({ record, reload }) {
  const navigate = useNavigate();
  const classId = record.classroom._id;
  const [day, setDay] = useState(null);
  const [marks, setMarks] = useState(record.marks ?? '');
  const [feedback, setFeedback] = useState(record.feedback || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    api(`/classrooms/${classId}/days/${record.labDate}`)
      .then(setDay)
      .catch(() => setDay({ rows: [], flagThreshold: 80 }));
  }, [classId, record.labDate, record._id]);

  const withRecords = (day?.rows || []).filter((r) => r.record);
  const index = withRecords.findIndex((r) => r.record.id === record._id);
  const prev = index > 0 ? withRecords[index - 1] : null;
  const next = index >= 0 ? withRecords[index + 1] : null;
  const nextToReview = withRecords.slice(index + 1).find((r) => r.record.status === 'submitted');
  const similarity = withRecords[index]?.record.similarity;
  const threshold = day?.flagThreshold ?? 80;

  async function review(action) {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await api(`/records/${record._id}/review`, {
        method: 'POST',
        body: { action, marks: marks === '' ? undefined : Number(marks), feedback },
      });
      if (nextToReview) navigate(`/records/${nextToReview.record.id}`);
      else {
        setMessage(action === 'approve' ? 'Approved. No more records waiting for review today.' : 'Sent back to the student.');
        await reload();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const reviewable = record.status !== 'draft';

  return (
    <div className="focused-page">
      <header className="topbar">
        <div className="topbar-left">
          <Link to={`/classes/${classId}/days/${record.labDate}`} className="muted">
            ← {niceDate(record.labDate)} submissions
          </Link>
          <span style={{ color: '#cbd5e1' }}>/</span>
          <span style={{ fontSize: 15, fontWeight: 600 }}>
            {record.student.name} · {record.student.rollNo}
          </span>
          <StatusBadge status={record.status} marks={record.marks} maxMarks={record.maxMarks} />
        </div>
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn btn-sm" disabled={!prev} onClick={() => navigate(`/records/${prev.record.id}`)}>
            ← Previous
          </button>
          <button type="button" className="btn btn-sm" disabled={!next} onClick={() => navigate(`/records/${next.record.id}`)}>
            Next student →
          </button>
        </div>
      </header>

      <div className="focused-body">
        {error && <div className="error" role="alert">{error}</div>}
        {message && <div className="success">{message}</div>}

        <div className="split">
          <section className="wide card">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <h1 style={{ fontSize: 20 }}>
                Exp {record.expNo} · {record.title || 'Untitled'}
              </h1>
              <span className="small muted">
                {record.submittedAt ? `Submitted ${dateTimeOf(record.submittedAt)}` : 'Not submitted yet'}
              </span>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              <strong>Aim:</strong> {record.aim}
            </div>
            {record.algorithm && (
              <div style={{ fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                <strong>Algorithm:</strong>
                {'\n'}
                {record.algorithm}
              </div>
            )}
            <div className="row" style={{ alignItems: 'stretch' }}>
              <div className="stack" style={{ flex: '2 1 220px', gap: 6 }}>
                <span className="small muted" style={{ fontWeight: 600 }}>OUTPUT</span>
                <pre className="output-box" style={{ flex: 1 }}>{record.output}</pre>
                {record.stdin && (
                  <>
                    <span className="small muted" style={{ fontWeight: 600 }}>INPUT GIVEN</span>
                    <pre className="output-box" style={{ minHeight: 0 }}>{record.stdin}</pre>
                  </>
                )}
              </div>
              <div className="stack" style={{ flex: '3 1 320px', minWidth: 0, gap: 6 }}>
                <span className="small muted" style={{ fontWeight: 600 }}>PROGRAM · {languageLabel(record.language).toUpperCase()}</span>
                <pre className="code-dark">{record.code}</pre>
              </div>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.6 }}>
              <strong>Result:</strong> {record.result}
            </div>
            <Link to={`/records/${record._id}/export`} className="small" style={{ fontWeight: 600 }}>
              Open print / export view →
            </Link>
          </section>

          <aside className="narrow">
            <section className="card stack" style={{ borderColor: '#c7d2fe' }}>
              <h2>Automatic checks</h2>
              <Check ok={record.outputSource === 'executed'} warn>
                {record.outputSource === 'executed' ? (
                  <>
                    <strong>Output verified.</strong> Produced by running this exact code on {dateTimeOf(record.verifiedRun?.at)}.
                  </>
                ) : (
                  <>
                    <strong>Output typed manually.</strong> It was not produced by a run of this code — check it matches.
                  </>
                )}
              </Check>
              <Check ok={record.inLab} warn>
                {record.inLab ? (
                  <>
                    <strong>Submitted in the lab</strong> with a valid session code.
                  </>
                ) : (
                  <>
                    <strong>Submitted late</strong> (no lab session code).
                  </>
                )}
              </Check>
              {day &&
                (similarity ? (
                  <Check ok={similarity.score < threshold}>
                    {similarity.score < threshold ? (
                      <>
                        <strong>Low similarity ({similarity.score}%)</strong> to other submissions that day.
                      </>
                    ) : (
                      <>
                        <strong>{similarity.score}% similar</strong> to {similarity.withRollNo}'s code.{' '}
                        <Link to={`/records/${similarity.withRecord}`}>Compare →</Link>
                      </>
                    )}
                  </Check>
                ) : (
                  <Check ok>
                    <strong>No other submissions</strong> to compare with yet.
                  </Check>
                ))}
              <p className="small muted" style={{ margin: 0 }}>
                AI pre-review and viva questions arrive in Phase 3.
              </p>
            </section>

            <section className="card stack">
              <h2>Your review</h2>
              {!reviewable && <div className="notice">This record is still a draft. You can review it once the student submits.</div>}
              <div className="field" style={{ maxWidth: 160 }}>
                <label htmlFor="marks">Marks (out of {record.maxMarks})</label>
                <input id="marks" type="number" min="0" max={record.maxMarks} className="input" value={marks} onChange={(e) => setMarks(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="feedback">Feedback to student</label>
                <textarea id="feedback" rows={4} className="textarea" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="What was good, what to fix" />
              </div>
              <div className="row">
                <button type="button" className="btn btn-success" style={{ flex: '1 1 140px' }} disabled={busy || !reviewable || marks === ''} onClick={() => review('approve')}>
                  Approve
                </button>
                <button type="button" className="btn btn-danger" style={{ flex: '1 1 140px' }} disabled={busy || !reviewable} onClick={() => review('changes')}>
                  Request changes
                </button>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
