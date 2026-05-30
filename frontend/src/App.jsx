import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout/Layout';
import HomePage from './pages/HomePage';
import UploadPage from './pages/UploadPage';
import NotarizePage from './pages/NotarizePage';
import VerifyPage from './pages/VerifyPage';
import HistoryPage from './pages/HistoryPage';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerificationDetailPage from './pages/VerificationDetailPage';

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-bg-primary">
      <div className="text-neon-blue font-orbitron text-sm animate-pulse tracking-widest">
        INITIALIZING BANS...
      </div>
    </div>
  );
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login"    element={user ? <Navigate to="/" /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/" /> : <RegisterPage />} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index                                element={<HomePage />} />
        <Route path="upload"                        element={<UploadPage />} />
        <Route path="notarize"                      element={<NotarizePage />} />
        <Route path="verify"                        element={<VerifyPage />} />
        <Route path="history"                       element={<HistoryPage />} />
        <Route path="history/verification/:id"      element={<VerificationDetailPage />} />
        <Route path="admin"                         element={<AdminPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="bg-grid" />
        <AppRoutes />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: 'rgba(10,18,40,0.95)',
              color: '#e2e8f0',
              border: '1px solid rgba(0,212,255,0.3)',
              fontFamily: 'Rajdhani, sans-serif',
              fontWeight: 600,
            },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  );
}