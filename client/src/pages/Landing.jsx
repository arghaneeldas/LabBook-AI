import './landing.css';

const features = [
  ['01', 'Write and run', 'Build programs in the browser with a code editor, custom input and remote execution.'],
  ['02', 'Create lab records', 'Turn experiments into structured lab records and export PDF or Word documents.'],
  ['03', 'Review submissions', 'Review day-wise submissions, verified outputs, similarity flags and marks.']
];

export default function Landing() {
  return <main className="lb-landing">
    <header className="lb-nav">
      <a className="lb-brand" href="/login"><img src="/labbook.svg" alt="" width="36" height="36"/>LabBook <span>AI</span></a>
      <nav aria-label="Main navigation"><a href="#features">Features</a><a href="#workflow">How it works</a></nav>
      <a className="lb-nav-action" href="/student/login" target="_blank" rel="noopener noreferrer">Student login ↗</a>
    </header>
    <section className="lb-hero">
      <div className="lb-copy">
        <div className="lb-eyebrow">DIGITAL LAB WORKSPACE</div>
        <h1>Your lab work, <em>all in one place.</em></h1>
        <p>Write and run lab programs, prepare records and submit them to your teacher. Manage classes and evaluate submissions in the same application.</p>
        <div className="lb-actions">
          <a className="lb-primary" href="/student/login" target="_blank" rel="noopener noreferrer">Student portal ↗</a>
          <a className="lb-secondary" href="/teacher/login" target="_blank" rel="noopener noreferrer">Teacher portal ↗</a>
        </div>
        <small>Student and teacher accounts open in separate tabs.</small>
      </div>
      <div className="lb-preview" aria-label="Illustrative lab record workflow">
        <div className="lb-preview-top"><span>● ● ●</span><span>Record editor · Example</span></div>
        <div className="lb-preview-body">
          <div className="lb-preview-label">PROGRAM <span>Python</span></div>
          <h2>Experiment 01</h2>
          <pre><code><span># Your first experiment</span>{'\n'}print("Hello, LabBook!")</code></pre>
          <div className="lb-output"><small>OUTPUT · EXAMPLE</small><div>Hello, LabBook!</div></div>
          <div className="lb-preview-footer"><span>Example output</span><span>PDF / DOCX</span></div>
        </div>
      </div>
    </section>
    <div className="lb-strip"><span>C · C++ · Java · Python · JavaScript</span><span>PDF and Word export</span><span>Teacher review</span></div>
    <section id="features" className="lb-section">
      <div className="lb-eyebrow">FEATURES</div><h2>Designed for students and teachers</h2>
      <div className="lb-features">{features.map(([n,title,description])=><article key={n}><span>{n}</span><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>
    <section id="workflow" className="lb-section lb-workflow"><div className="lb-eyebrow">HOW IT WORKS</div><h2>A typical lab session</h2><div className="lb-steps">{['Join a classroom','Run an experiment','Submit a record','Receive feedback'].map((s,i)=><div key={s}><b>{i+1}</b>{s}</div>)}</div></section>
    <footer className="lb-footer"><a className="lb-brand" href="/login"><img src="/labbook.svg" alt="" width="28" height="28"/>LabBook AI</a><span>Built for academic programming labs.</span><a href="https://github.com/arghaneeldas/LabBook-AI" target="_blank" rel="noopener noreferrer">GitHub ↗</a></footer>
  </main>;
}
