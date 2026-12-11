import './landing.css';

const features = [
  ['01', 'Write and run', 'Build programs in the browser with a code editor, custom input and remote execution.'],
  ['02', 'Document your work', 'Turn experiments into structured lab records and export PDF or Word documents.'],
  ['03', 'Review with confidence', 'Review day-wise submissions, verified outputs, similarity flags and marks.']
];

export default function Landing() {
  return <main className="lb-landing">
    <header className="lb-nav">
      <a className="lb-brand" href="/login"><img src="/labbook.svg" alt="" width="36" height="36"/>LabBook <span>AI</span></a>
      <nav aria-label="Main navigation"><a href="#features">Features</a><a href="#workflow">How it works</a></nav>
      <a className="lb-nav-action" href="/student/login" target="_blank" rel="noopener noreferrer">Get started ↗</a>
    </header>
    <section className="lb-hero">
      <div className="lb-copy">
        <div className="lb-eyebrow">THE DIGITAL LAB WORKSPACE</div>
        <h1>From your first line of code to your <em>final lab record.</em></h1>
        <p>One workspace for students to code, document and submit experiments — and for teachers to review, evaluate and guide their progress.</p>
        <div className="lb-actions">
          <a className="lb-primary" href="/student/login" target="_blank" rel="noopener noreferrer">Student portal ↗</a>
          <a className="lb-secondary" href="/teacher/login" target="_blank" rel="noopener noreferrer">Teacher portal ↗</a>
        </div>
        <small>Independent portals · Open in separate tabs</small>
      </div>
      <div className="lb-preview" aria-label="Illustrative lab record workflow">
        <div className="lb-preview-top"><span>● ● ●</span><span>LAB WORKSPACE / PREVIEW</span></div>
        <div className="lb-preview-body">
          <div className="lb-preview-label">EXPERIMENT 01 <span>Python</span></div>
          <h2>Hello, LabBook.</h2>
          <pre><code><span># Your first experiment</span>{'\n'}print("Hello, LabBook!")</code></pre>
          <div className="lb-output"><small>OUTPUT · EXAMPLE</small><div>Hello, LabBook!</div></div>
          <div className="lb-preview-footer"><span>✓ Example output</span><span>PDF / DOCX</span></div>
        </div>
      </div>
    </section>
    <div className="lb-strip"><span>Browser-based workspace</span><span>Remote code execution</span><span>Digital lab records</span></div>
    <section id="features" className="lb-section">
      <div className="lb-eyebrow">BUILT FOR THE LAB</div><h2>Everything in one workflow.</h2>
      <div className="lb-features">{features.map(([n,title,description])=><article key={n}><span>{n}</span><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>
    <section id="workflow" className="lb-section lb-workflow"><div className="lb-eyebrow">HOW IT WORKS</div><h2>Less paperwork. More learning.</h2><div className="lb-steps">{['Join a classroom','Run an experiment','Submit a record','Receive feedback'].map((s,i)=><div key={s}><b>{i+1}</b>{s}</div>)}</div></section>
    <footer className="lb-footer"><a className="lb-brand" href="/login"><img src="/labbook.svg" alt="" width="28" height="28"/>LabBook AI</a><span>Built for academic programming labs.</span><a href="https://github.com/arghaneeldas/LabBook-AI" target="_blank" rel="noopener noreferrer">GitHub ↗</a></footer>
  </main>;
}
