import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { api } from '../api.js';
import { StatusBadge } from '../components/Badges.jsx';
import { LANGUAGES, dateTimeOf, timeOf } from '../utils/format.js';

const FIELDS = ['labDate', 'expNo', 'title', 'aim', 'algorithm', 'language', 'code', 'stdin', 'output', 'result'];

const STARTER = {
  c: '#include <stdio.h>\n\nint main() {\n    \n    return 0;\n}\n',
  cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n',
  java: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        \n    }\n}\n',
  python: '',
  javascript: '',
};

export default function RecordEditor({ record, canEdit, reload }) {
  const [form, setForm] = useState(() => {
    const f = {};
    FIELDS.forEach((k) => (f[k] = record[k] ?? ''));
    if (!f.code) f.code = STARTER[f.language] || '';
    return f;
  });
  const [outputSource, setOutputSource] = useState(record.outputSource);
  const [verifiedRun, setVerifiedRun] = useState(record.verifiedRun);
  const [save, setSave] = useState({ state: 'saved', at: record.updatedAt });
  const [runner, setRunner] = useState(null); // null = unknown, true/false
  const [running, setRunning] = useState(false);
  const [runInfo, setRunInfo] = useState(null); // { ok, message, detail }
  const [showSubmit, setShowSubmit] = useState(false);
  const [sessionCode, setSessionCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const formRef = useRef(form);
  const version = useRef(0); // increases on every edit
  const timer = useRef(null);
  const readOnly = !canEdit;

  useEffect(() => {
    api('/run/status')
      .then((d) => setRunner(d.configured))
      .catch(() => setRunner(false));
  }, []);

  const saveNow = useCallback(async () => {
    clearTimeout(timer.current);
    if (readOnly) return;
    const v = version.current;
    setSave((s) => ({ ...s, state: 'saving' }));
    try {
      const body = {};
      FIELDS.forEach((k) => (body[k] = formRef.current[k]));
      const d = await api(`/records/${record._id}`, { method: 'PUT', body });
      setOutputSource(d.record.outputSource);
      setSave({ state: version.current === v ? 'saved' : 'unsaved', at: new Date() });
    } catch (err) {
      setSave({ state: 'error', message: err.message });
      throw err;
    }
  }, [record._id, readOnly]);

  // Auto-save 1.2 s after the last change
  function update(key, value) {
    if (readOnly) return;
    const next = { ...formRef.current, [key]: value };
    formRef.current = next;
    setForm(next);
    version.current += 1;
    setSave((s) => ({ ...s, state: 'unsaved' }));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveNow().catch(() => {}), 1200);
    if (key === 'output' || key === 'code' || key === 'stdin' || key === 'language') setOutputSource('manual');
  }

  // Save before leaving the page
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const warn = (e) => {
      if (save.state === 'unsaved' || save.state === 'saving') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [save.state]);

  async function run() {
    setRunInfo(null);
    setError('');
    setRunning(true);
    try {
      await saveNow();
      const { result, record: saved } = await api('/run', {
        method: 'POST',
        body: { recordId: record._id, language: form.language, code: form.code, stdin: form.stdin },
      });
      if (result.statusId === 3 && saved) {
        const next = { ...formRef.current, output: saved.output };
        formRef.current = next;
        setForm(next);
        setOutputSource('executed');
        setVerifiedRun(saved.verifiedRun);
        setRunInfo({ ok: true, message: `Ran successfully in ${result.timeSec ?? '?'} s` });
      } else {
        setRunInfo({
          ok: false,
          message: result.status,
          detail: result.compileOutput || result.stderr || result.stdout || 'No output',
        });
      }
    } catch (err) {
      setRunInfo({ ok: false, message: err.message });
    } finally {
      setRunning(false);
    }
  }

  async function submit(withCode) {
    setError('');
    setBusy(true);
    try {
      await saveNow();
      await api(`/records/${record._id}/submit`, { method: 'POST', body: { sessionCode: withCode ? sessionCode : '' } });
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const saveLabel =
    save.state === 'saving'
      ? 'Saving…'
      : save.state === 'unsaved'
        ? 'Unsaved changes'
        : save.state === 'error'
          ? `Not saved: ${save.message}`
          : `Saved ${timeOf(save.at)}`;
  const lang = LANGUAGES.find((l) => l.id === form.language) || LANGUAGES[0];

  return (
    <div className="focused-page">
      <header className="topbar">
        <div className="topbar-left">
          <Link to={`/classes/${record.classroom._id}`} className="muted">
            ← {record.classroom.name}
          </Link>
          <span style={{ color: '#cbd5e1' }}>/</span>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Experiment {form.expNo}</span>
          {canEdit ? (
            <span className={`badge round ${save.state === 'error' ? 'red' : 'gray'}`}>
              {record.status === 'changes_requested' ? 'Needs changes · ' : 'Draft · '}
              {saveLabel}
            </span>
          ) : (
            <StatusBadge status={record.status} marks={record.marks} maxMarks={record.maxMarks} studentView />
          )}
          {record.status !== 'draft' && record.submittedAt && (
            <span className={`badge round ${record.inLab ? 'green' : 'amber'}`}>{record.inLab ? 'In-lab session ✓' : 'Submitted late'}</span>
          )}
        </div>
        <div className="row">
          <Link to={`/records/${record._id}/export`} className="btn" onClick={() => saveNow().catch(() => {})}>
            Preview &amp; export
          </Link>
          {canEdit && (
            <button type="button" className="btn btn-primary" onClick={() => setShowSubmit(!showSubmit)}>
              {record.status === 'changes_requested' ? 'Resubmit' : 'Submit for review'}
            </button>
          )}
        </div>
      </header>

      <div className="focused-body">
        {error && <div className="error" role="alert">{error}</div>}

        {record.feedback && record.status !== 'draft' && (
          <div className={record.status === 'changes_requested' ? 'notice' : 'success'}>
            <strong>Teacher's feedback:</strong> {record.feedback}
          </div>
        )}

        {showSubmit && canEdit && (
          <section className="card stack">
            <h2>Submit for review</h2>
            <p className="muted" style={{ margin: 0 }}>
              Enter the lab session code your teacher shows in the lab. Submitting without it marks your record as <strong>late</strong>.
            </p>
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <div className="field" style={{ width: 200 }}>
                <label htmlFor="sessionCode">Lab session code</label>
                <input id="sessionCode" className="input mono" value={sessionCode} maxLength={8} onChange={(e) => setSessionCode(e.target.value.toUpperCase())} placeholder="7Q4K" />
              </div>
              <button type="button" className="btn btn-primary" disabled={busy || !sessionCode} onClick={() => submit(true)}>
                Submit (in-lab)
              </button>
              <button type="button" className="btn" disabled={busy} onClick={() => submit(false)}>
                Submit without code (late)
              </button>
            </div>
          </section>
        )}

        <section className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 }}>
          <div className="field">
            <label htmlFor="expNo">Experiment no.</label>
            <input id="expNo" type="number" min="1" className="input" value={form.expNo} disabled={readOnly} onChange={(e) => update('expNo', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="labDate">Lab date</label>
            <input id="labDate" type="date" className="input" value={form.labDate} disabled={readOnly} onChange={(e) => update('labDate', e.target.value)} />
          </div>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="title">Title</label>
            <input id="title" className="input" value={form.title} disabled={readOnly} onChange={(e) => update('title', e.target.value)} />
          </div>
        </section>

        <div className="split">
          <div className="wide">
            <section className="editor-card">
              <div className="editor-bar">
                <div className="row" style={{ gap: 8 }}>
                  <label htmlFor="language">Language</label>
                  <select id="language" value={form.language} disabled={readOnly} onChange={(e) => update('language', e.target.value)}>
                    {LANGUAGES.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                  <span className="small" style={{ color: '#94a3b8' }}>
                    {form.language === 'java' ? 'Main.java' : `program.${lang.ext}`}
                  </span>
                </div>
                {canEdit && (
                  <button type="button" className="btn btn-run" onClick={run} disabled={running || runner === false}>
                    {running ? 'Running…' : '▶ Run code'}
                  </button>
                )}
              </div>
              <Editor
                height="440px"
                theme="vs-dark"
                language={lang.monaco}
                value={form.code}
                onChange={(v) => update('code', v ?? '')}
                options={{ readOnly, minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false, automaticLayout: true, tabSize: 4 }}
              />
            </section>

            {runner === false && canEdit && (
              <div className="notice">The code runner isn't set up on the server yet, so type your output in manually (it will be marked “Manual”).</div>
            )}

            <div className="row" style={{ alignItems: 'stretch' }}>
              <section className="card stack" style={{ flex: '1 1 220px', padding: 16, gap: 8 }}>
                <label htmlFor="stdin" style={{ fontSize: 13, fontWeight: 600 }}>
                  Input (stdin)
                </label>
                <textarea id="stdin" rows={6} className="textarea mono" value={form.stdin} disabled={readOnly} onChange={(e) => update('stdin', e.target.value)} placeholder="Values your program reads with scanf / input()" />
              </section>
              <section className="card stack" style={{ flex: '2 1 320px', padding: 16, gap: 8 }}>
                <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                  <label htmlFor="output" style={{ fontSize: 13, fontWeight: 600 }}>
                    Output
                  </label>
                  {outputSource === 'executed' ? (
                    <span className="badge green">
                      Verified run · {dateTimeOf(verifiedRun?.at)}
                      {verifiedRun?.timeSec != null ? ` · ${verifiedRun.timeSec} s` : ''}
                    </span>
                  ) : (
                    <span className="badge amber">Manual — run the code to verify</span>
                  )}
                </div>
                {runInfo && !runInfo.ok && (
                  <pre className="output-box error-out">
                    {runInfo.message}
                    {runInfo.detail ? `\n\n${runInfo.detail}` : ''}
                  </pre>
                )}
                <textarea id="output" rows={7} className="textarea mono" value={form.output} disabled={readOnly} onChange={(e) => update('output', e.target.value)} />
              </section>
            </div>
          </div>

          <aside className="narrow">
            <section className="card stack">
              <h2>Record details</h2>
              <div className="field">
                <label htmlFor="aim">Aim</label>
                <textarea id="aim" rows={3} className="textarea" value={form.aim} disabled={readOnly} onChange={(e) => update('aim', e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="algorithm">Algorithm</label>
                <textarea id="algorithm" rows={8} className="textarea" value={form.algorithm} disabled={readOnly} onChange={(e) => update('algorithm', e.target.value)} placeholder={'1. Start.\n2. ...\n3. Stop.'} />
              </div>
              <div className="field">
                <label htmlFor="result">Result</label>
                <textarea id="result" rows={3} className="textarea" value={form.result} disabled={readOnly} onChange={(e) => update('result', e.target.value)} />
              </div>
            </section>
            <section className="ai-card stack" style={{ gap: 8 }}>
              <h2 style={{ color: '#312e81', fontSize: 15 }}>Before you submit</h2>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.7, color: '#3730a3' }}>
                <li>Run the code here so the output is marked Verified.</li>
                <li>Editing the code or output after running removes the Verified mark.</li>
                <li>Fill in Title, Aim, Code, Output and Result.</li>
                <li>Submit in the lab with the session code to be marked In-lab.</li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
