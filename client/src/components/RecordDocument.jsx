import { COLLEGE_NAME, dateTimeOf, slashDate } from '../utils/format.js';

// The record as it looks on paper. Used on the export preview page.
// layout = 'book'   -> left page OUTPUT, right page AIM/ALGORITHM/PROGRAM/RESULT
// layout = 'single' -> one page, output and program side by side
export default function RecordDocument({ record, layout = 'book' }) {
  const student = record.student || {};
  const signatures = (
    <div className="signatures">
      <div>
        Student: {student.name} {student.rollNo ? `(${student.rollNo})` : ''}
      </div>
      <div style={{ textAlign: 'right' }}>Teacher's signature</div>
    </div>
  );

  const verifiedNote =
    record.outputSource === 'executed' ? (
      <div className="verified-note">
        ✓ Output verified by LabBook AI · executed {dateTimeOf(record.verifiedRun?.at)}
        {record.inLab ? ' · in-lab session' : ''}
      </div>
    ) : null;

  const heading = (
    <>
      <div className="paper-head">
        <span>Exp. No. {record.expNo}</span>
        <span>{COLLEGE_NAME}</span>
        <span>Date: {slashDate(record.labDate)}</span>
      </div>
      <h2>{record.title}</h2>
      <div className="section">
        <strong>Aim:</strong> {record.aim}
      </div>
      {record.algorithm && (
        <div className="section">
          <strong>Algorithm:</strong>
          {'\n'}
          {record.algorithm}
        </div>
      )}
    </>
  );

  if (layout === 'single') {
    return (
      <article className="paper single" aria-label={`Experiment ${record.expNo}`}>
        {heading}
        <div className="two-col">
          <div>
            <div className="col-label">OUTPUT</div>
            <pre>{record.output}</pre>
          </div>
          <div>
            <div className="col-label">PROGRAM</div>
            <pre>{record.code}</pre>
          </div>
        </div>
        {verifiedNote}
        <div className="section">
          <strong>Result:</strong> {record.result}
        </div>
        {signatures}
      </article>
    );
  }

  return (
    <div className="spread">
      <article className="paper" aria-label="Left page – output" style={{ borderRight: '1px dashed #cbd5e1' }}>
        <div className="paper-head">
          <span>{COLLEGE_NAME}</span>
          <span>Exp. No. {record.expNo}</span>
        </div>
        <h2 style={{ letterSpacing: '0.04em' }}>OUTPUT</h2>
        <pre style={{ fontSize: 13, lineHeight: 1.8 }}>{record.output}</pre>
        {verifiedNote}
        {signatures}
      </article>
      <article className="paper" aria-label="Right page – program">
        {heading}
        <div className="section">
          <strong>Program:</strong>
        </div>
        <pre>{record.code}</pre>
        <div className="section">
          <strong>Result:</strong> {record.result}
        </div>
      </article>
    </div>
  );
}
