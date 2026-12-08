import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import RecordDocument from '../components/RecordDocument.jsx';
import { exportPdf } from '../utils/exportPdf.js';
import { exportDocx } from '../utils/exportDocx.js';
import { fileSafe } from '../utils/format.js';

// mode = 'single' -> /records/:id/export   (one experiment)
// mode = 'book'   -> /classes/:id/book     (all submitted experiments of a class)
export default function ExportPreview({ mode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [records, setRecords] = useState(null);
  const [layout, setLayout] = useState('book');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    const req = mode === 'book' ? api(`/records/book?classroom=${id}`).then((d) => d.records) : api(`/records/${id}`).then((d) => [d.record]);
    req.then(setRecords).catch((e) => setError(e.message));
  }, [id, mode]);

  const first = records?.[0];
  const baseName =
    mode === 'book'
      ? `${fileSafe(first?.student?.rollNo)}_${fileSafe(first?.classroom?.name)}_record_book`
      : `${fileSafe(first?.student?.rollNo)}_Exp${first?.expNo}_${fileSafe(first?.title)}`;

  async function download(kind) {
    setError('');
    setBusy(kind);
    try {
      if (kind === 'pdf') exportPdf(records, { layout, fileName: `${baseName}.pdf` });
      else await exportDocx(records, { layout, fileName: `${baseName}.docx` });
    } catch (err) {
      setError(`Export failed: ${err.message}`);
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="focused-page" style={{ background: '#e2e8f0' }}>
      <header className="topbar">
        <div className="topbar-left">
          <button type="button" className="btn btn-sm" onClick={() => navigate(-1)}>
            ← Back
          </button>
          <span style={{ fontSize: 15, fontWeight: 600 }}>
            {mode === 'book' ? `Full record book${first ? ` · ${first.classroom?.name}` : ''}` : `Export · Experiment ${first?.expNo ?? ''}`}
          </span>
        </div>
        <div className="segmented" role="group" aria-label="Layout">
          <button type="button" className={layout === 'book' ? 'on' : ''} onClick={() => setLayout('book')}>
            Book spread
          </button>
          <button type="button" className={layout === 'single' ? 'on' : ''} onClick={() => setLayout('single')}>
            Single page
          </button>
        </div>
        <div className="row">
          <button type="button" className="btn" disabled={!records?.length || busy} onClick={() => download('docx')}>
            {busy === 'docx' ? 'Preparing…' : 'Download Word'}
          </button>
          <button type="button" className="btn btn-primary" disabled={!records?.length || busy} onClick={() => download('pdf')}>
            {busy === 'pdf' ? 'Preparing…' : 'Download PDF'}
          </button>
        </div>
      </header>

      <div className="doc-wrap">
        {error && <div className="error" role="alert">{error}</div>}
        {!records && !error && <p className="muted">Loading…</p>}
        {records?.length === 0 && (
          <div className="card empty">
            Nothing to export yet. <Link to="/">Go back</Link>
          </div>
        )}
        {layout === 'book' && records?.length > 0 && (
          <p className="small muted" style={{ margin: 0 }}>
            Book spread: output on the left page, program on the right page — like a handwritten record book.
          </p>
        )}
        {records?.map((r) => (
          <RecordDocument key={r._id} record={r} layout={layout} />
        ))}
      </div>
    </div>
  );
}
