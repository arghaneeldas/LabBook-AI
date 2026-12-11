import { Logo } from '../components/Layout.jsx';
import './landing.css';

export default function Landing() {
  return <main className="auth lb-portal">
    <section className="auth-brand lb-brand-panel">
      <div className="brand" style={{color:'#fff',padding:0,fontSize:22}}><Logo size={42}/>LabBook AI</div>
      <h1>Code. Document.<br/> <span style={{color:'#a9c4ff'}}>Learn.</span></h1>
      <p>A digital workspace for academic lab experiments, from writing your first program to submitting your completed lab record.</p>
      <div style={{display:'grid',gap:14,marginTop:12}}>
        {['Run programs and verify outputs','Export lab records in PDF or Word','Submit experiments and receive feedback'].map(item=><div key={item} style={{display:'flex',alignItems:'center',gap:12,fontSize:15,color:'#e0e7ff'}}><span aria-hidden="true" style={{color:'#a9c4ff',fontWeight:700}}>✓</span>{item}</div>)}
      </div>
    </section>
    <div className="auth-form-wrap">
      <section className="auth-form lb-portal-form">
        <div className="lb-portal-heading">
          <span className="lb-kicker">LABBOOK AI</span>
          <h1>Welcome to LabBook AI</h1>
          <p className="muted">Choose your portal to continue.</p>
        </div>
        <a className="lb-role lb-role-student" href="/student/login" target="_blank" rel="noopener noreferrer">
          <span className="lb-role-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5-10-5ZM6 11v6c4 3 8 3 12 0v-6M22 9v7"/></svg></span>
          <span><strong>Student portal</strong><small>Write programs, create records and submit work.</small></span><span aria-hidden="true">↗</span>
        </a>
        <a className="lb-role" href="/teacher/login" target="_blank" rel="noopener noreferrer">
          <span className="lb-role-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="13" rx="2"/><path d="M12 16v5M8 21h8M7 8h10M7 12h6"/></svg></span>
          <span><strong>Teacher portal</strong><small>Manage classes, review records and assign marks.</small></span><span aria-hidden="true">↗</span>
        </a>
        <footer className="lb-portal-footer">Digital lab records &amp; review <span>·</span> <a href="https://github.com/arghaneeldas/LabBook-AI" target="_blank" rel="noopener noreferrer">GitHub</a></footer>
      </section>
    </div>
  </main>;
}
