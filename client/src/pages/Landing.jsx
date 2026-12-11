import { AuthBrand } from './Login.jsx';
import './landing.css';

export default function Landing() {
  return <main className="auth lb-portal">
    <AuthBrand />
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
        <p className="lb-portal-note">Each portal opens in a separate tab, so both accounts can be used independently.</p>
        <footer className="lb-portal-footer">Digital lab records &amp; review <span>·</span> <a href="https://github.com/arghaneeldas/LabBook-AI" target="_blank" rel="noopener noreferrer">GitHub</a></footer>
      </section>
    </div>
  </main>;
}
