import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components';
import { PrivateRoute } from './components/PrivateRoute';
import { AdminRoute } from './components/AdminRoute';
import { ToastContainer } from './components/Toast';
import { useAuthStore } from './store/auth';
import {
  DashboardPage,
  DomainListPage,
  DomainDetailPage,
  AlertSettingsPage,
  LoginPage,
  RegisterPage,
  VerifyEmailPage,
  ForgotPasswordPage,
  AdminUsersPage,
  AdminUserEditPage
} from './pages';

function App() {
  const { fetchCurrentUser, isAuthenticated } = useAuthStore();

  useEffect(() => {
    fetchCurrentUser();
  }, []);

  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        {/* 公开路由 */}
        <Route path="/login" element={
          isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />
        } />
        <Route path="/register" element={
          isAuthenticated ? <Navigate to="/" replace /> : <RegisterPage />
        } />
        <Route path="/verify/:token" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={
          isAuthenticated ? <Navigate to="/" replace /> : <ForgotPasswordPage />
        } />

        {/* 受保护路由 */}
        <Route path="/" element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }>
          <Route index element={<DashboardPage />} />
          <Route path="domains" element={<DomainListPage />} />
          <Route path="domains/:id" element={<DomainDetailPage />} />
          <Route path="domains/:id/edit" element={<DomainListPage />} />
          <Route path="alerts" element={<AlertSettingsPage />} />
          
          {/* 管理员路由 */}
          <Route path="admin/users" element={
            <AdminRoute>
              <AdminUsersPage />
            </AdminRoute>
          } />
          <Route path="admin/users/:id" element={
            <AdminRoute>
              <AdminUserEditPage />
            </AdminRoute>
          } />
        </Route>

        {/* 404 重定向 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
