import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { OutputBadge, SessionBadge, StatusBadge } from '../components/Badges.jsx';
import { niceDate, timeOf } from '../utils/format.js';

export function SimilarityBadge({ similarity, threshold }) {
  if (!similarity) return <span className="muted">—</span>;
  const flagged = similarity.score >= threshold;
  if (!flagged) return <span className="muted">{similarity.score}%</span>;
  return (
    <Link to={`/records/${similarity.withRecord}`} className="badge red" title="Open the matching record">
      {similarity.score}% · {String(similarity.withRollNo || '').slice(-5)}
    </Link>
  );
}

export default function DaySubmissions() {
  const { id, date } = useParams();
  const [data, setData] = useState(null);
  const [classroom, setClassroom] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(new Set());
  const [bulkMarks, setBulkMarks] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(() => api(`/classrooms/${id}/days/${date}`).then(setData), [id, date]);

  useEffect(() => {
    load().catch((e) => setError(e.message));
    api(`/classrooms/${id}`).then((d) => setClassroom(d.classroom)).catch(() => {});
  }, [id, date, load]);

  const rows = data?.rows || [];
  const threshold = data?.flagThreshold ?? 80;
  const isFlagged = (r) => r.record?.similarity && r.record.similarity.score >= threshold;

  const counts = useMemo(
    () => ({
      all: rows.length,
      review: rows.filter((r) => r.record?.status === 'submitted').length,
      approved: rows.filter((r) => r.record?.status === 'approved').length,
      missing: rows.filter((r) => !r.record).length,
      flagged: rows.filter(isFlagged).length,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, threshold]
  );

  const visible = rows.filter((r) => {
    if (filter === 'review' && r.record?.status !== 'submitted') return false;
    if (filter === 'approved' && r.record?.status !== 'approved') return false;
    if (filter === 'missing' && r.record) return false;
    if (filter === 'flagged' && !isFlagged(r)) return false;
    const q = search.trim().toLowerCase();
    return !q || r.student.name.toLowerCase().includes(q) || String(r.student.rollNo || '').toLowerCase().includes(q);
  });

  const selectable = visible.filter((r) => r.record?.status === 'submitted');
  const allSelected = selectable.length > 0 && selectable.every((r) => selected.has(r.record.id));

  function toggle(recordId) {
    const next = new Set(selected);
    if (next.has(recordId)) next.delete(recordId);
    else next.add(recordId);
    setSelected(next);
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(selectable.map((r) => r.record.id)));
  }

  async function bulkApprove() {
    setError('');
    setMessage('');
    try {
      const d = await api('/records/bulk-approve', { method: 'POST', body: { ids: [...selected], marks: Number(bulkMarks) } });
      setMessage(`Approved ${d.approved} record(s).`);
      setSelected(new Set());
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const pills = [
    ['all', `All ${counts.all}`],
    ['review', `To review ${counts.review}`],
    ['approved', `Approved ${counts.approved}`],
    ['missing', `Not submitted ${counts.missing}`],
    ['flagged', `Flagged ${counts.flagged}`],
  ];

  return (
    <div className="focused-page">
      <header className="topbar">
        <div className="topbar-left">
          <Link to={`/classes/${id}`} className="muted">
            ← {classroom?.name || 'Class'}
          </Link>
          <span style={{ color: '#cbd5e1' }}>/</span>
          <span style={{ fontSize: 15, fontWeight: 600 }}>{niceDate(date, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
        </div>
        <div className="row">
          <div className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <label htmlFor="bulkMarks">Marks</label>
            <input id="bulkMarks" type="number" min="0" max="10" className="input" style={{ width: 80, height: 40 }} value={bulkMarks} onChange={(e) => setBulkMarks(e.target.value)} />
          </div>
          <button type="button" className="btn btn-primary" disabled={!selected.size || bulkMarks === ''} onClick={bulkApprove}>
            Approve selected ({selected.size})
          </button>
        </div>
      </header>

      <main className="focused-body">
        {error && <div className="error" role="alert">{error}</div>}
        {message && <div className="success">{message}</div>}

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row" role="tablist" aria-label="Filter" style={{ gap: 8 }}>
            {pills.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={`pill${filter === key ? ' active' : ''}${key === 'flagged' && filter !== key && counts.flagged ? ' danger' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
          <input aria-label="Search students" className="input" style={{ width: 260 }} placeholder="Search name or USN" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <section className="card flush">
          {!data ? (
            <div className="empty">Loading…</div>
          ) : (
            <table className="table" style={{ minWidth: 980 }}>
              <thead>
                <tr>
                  <th>
                    <input type="checkbox" aria-label="Select all to review" checked={allSelected} onChange={toggleAll} disabled={!selectable.length} />
                  </th>
                  <th>USN</th>
                  <th>Student</th>
                  <th>Exp</th>
                  <th>Submitted</th>
                  <th>Session</th>
                  <th>Output</th>
                  <th>Similarity</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map(({ student, record }) => (
                  <tr key={`${student._id}-${record?.id || 'none'}`} className={record && isFlagged({ record }) ? 'flagged' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Select ${student.name}`}
                        disabled={record?.status !== 'submitted'}
                        checked={Boolean(record && selected.has(record.id))}
                        onChange={() => toggle(record.id)}
                      />
                    </td>
                    <td className="muted">{student.rollNo}</td>
                    <td style={{ fontWeight: 600 }}>{student.name}</td>
                    {record ? (
                      <>
                        <td>{record.expNo}</td>
                        <td className="muted">{timeOf(record.submittedAt)}</td>
                        <td><SessionBadge inLab={record.inLab} /></td>
                        <td><OutputBadge source={record.outputSource} /></td>
                        <td><SimilarityBadge similarity={record.similarity} threshold={threshold} /></td>
                        <td><StatusBadge status={record.status} marks={record.marks} maxMarks={record.maxMarks} /></td>
                        <td style={{ textAlign: 'right' }}>
                          <Link to={`/records/${record.id}`} style={{ fontWeight: 600 }}>
                            {record.status === 'submitted' ? 'Review →' : 'View →'}
                          </Link>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="muted">—</td>
                        <td className="muted">—</td>
                        <td className="muted">—</td>
                        <td className="muted">—</td>
                        <td className="muted">—</td>
                        <td><span className="badge gray">Not submitted</span></td>
                        <td />
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="row small muted" style={{ justifyContent: 'space-between', padding: '14px 16px', borderTop: '1px solid var(--line)' }}>
            <span>
              Showing {visible.length} of {rows.length}
            </span>
            <span>Similarity compares code from the same experiment after removing comments, spacing and variable names. Flagged at {threshold}%+.</span>
          </div>
        </section>
      </main>
    </div>
  );
}
