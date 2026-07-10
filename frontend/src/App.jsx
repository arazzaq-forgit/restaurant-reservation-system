import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import NewReservation from './pages/NewReservation';
import MyReservations from './pages/MyReservations';
import AdminDashboard from './pages/AdminDashboard';
import AdminTables from './pages/AdminTables';
import ProtectedRoute from './routes/ProtectedRoute';
import { useAuth } from './context/AuthContext';

function Home() {
  const { user } = useAuth();
  if (!user) return <Landing />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/my-reservations'} replace />;
}

export default function App() {
  const { user } = useAuth();
  const isAdminSurface = user?.role === 'admin';

  return (
    <div className={`app-shell ${isAdminSurface ? 'admin-surface' : ''}`}>
      <Navbar />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/reserve"
            element={
              <ProtectedRoute role="customer">
                <NewReservation />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-reservations"
            element={
              <ProtectedRoute role="customer">
                <MyReservations />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/tables"
            element={
              <ProtectedRoute role="admin">
                <AdminTables />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<div className="page"><h2>Page not found</h2><p className="muted">That page doesn't exist.</p></div>} />
        </Routes>
      </main>
    </div>
  );
}
