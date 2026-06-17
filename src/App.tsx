import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import LicenseList from '@/pages/licenses/LicenseList';
import ApplicationList from '@/pages/applications/ApplicationList';
import CalendarView from '@/pages/CalendarView';
import Analytics from '@/pages/Analytics';
import Settings from '@/pages/Settings';
import NotFound from '@/pages/NotFound';
import ProtectedRoute from '@/components/ProtectedRoute/ProtectedRoute';
import ToastContainer from '@/components/Toast/ToastContainer';
import { useAuthStore } from '@/store/useAuthStore';
import { useLicenseStore } from '@/store/useLicenseStore';
import { useApplicationStore } from '@/store/useApplicationStore';

const AppRoutes: React.FC = () => {
  const { currentUser, init: initAuth, loading: authLoading } = useAuthStore();
  const { fetchLicenses } = useLicenseStore();
  const { fetchApplications } = useApplicationStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (currentUser) {
      fetchLicenses();
      fetchApplications();
    }
  }, [currentUser, fetchLicenses, fetchApplications]);

  if (authLoading && !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/403" element={<NotFound type="403" />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/licenses"
          element={
            <ProtectedRoute>
              <Layout>
                <LicenseList />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/applications"
          element={
            <ProtectedRoute>
              <Layout>
                <ApplicationList />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <Layout>
                <CalendarView />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute requiredRole={['admin', 'manager']}>
              <Layout>
                <Analytics />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Layout>
                <Settings />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound type="404" />} />
      </Routes>
      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}
