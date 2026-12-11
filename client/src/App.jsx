import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Login, { AuthBrand } from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import StudentClass from './pages/StudentClass.jsx';
import TeacherDashboard from './pages/TeacherDashboard.jsx';
import TeacherClass from './pages/TeacherClass.jsx';
import DaySubmissions from './pages/DaySubmissions.jsx';
import RecordPage from './pages/RecordPage.jsx';
import ExportPreview from './pages/ExportPreview.jsx';

function Protected({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-screen">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

function Home() {
  const { user } = useAuth();
  return user.role === 'teacher' ? <TeacherDashboard /> : <StudentDashboard />;
}

function ClassPage() {
  const { user } = useAuth();
  return user.role === 'teacher' ? <TeacherClass /> : <StudentClass />;
}

function PortalChoice() {
  return <div className="auth"><AuthBrand /><div className="auth-form-wrap"><section className="auth-form"><h1>Choose your portal</h1><p className="muted">Open either portal in a separate browser tab.</p><a className="btn btn-primary" href="/student/login" target="_blank" rel="noopener noreferrer">Student login ↗</a><a className="btn" href="/teacher/login" target="_blank" rel="noopener noreferrer">Teacher login ↗</a></section></div></div>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PortalChoice />} />
      <Route path="/student/login" element={<Login key="student" role="student" />} />
      <Route path="/teacher/login" element={<Login key="teacher" role="teacher" />} />
      <Route path="/register" element={<Navigate to="/login" replace />} />
      <Route path="/student/register" element={<Register key="student" role="student" />} />
      <Route path="/teacher/register" element={<Register key="teacher" role="teacher" />} />
      <Route path="/" element={<Protected><Home /></Protected>} />
      <Route path="/classes/:id" element={<Protected><ClassPage /></Protected>} />
      <Route path="/classes/:id/days/:date" element={<Protected role="teacher"><DaySubmissions /></Protected>} />
      <Route path="/classes/:id/book" element={<Protected role="student"><ExportPreview mode="book" /></Protected>} />
      <Route path="/records/:id" element={<Protected><RecordPage /></Protected>} />
      <Route path="/records/:id/export" element={<Protected><ExportPreview mode="single" /></Protected>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
