import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/admin/Dashboard';
import { Orders } from './pages/admin/Orders';
import { OrderDetail } from './pages/admin/OrderDetail';
import { UsersPage } from './pages/admin/Users';
import { Profile } from './pages/admin/Profile';
import { ChangePassword } from './pages/admin/ChangePassword';
import { Notifications } from './pages/admin/Notifications';
import { Landing } from './pages/Landing';
import { Register } from './pages/Register';
import { ForgotPassword } from './pages/ForgotPassword';
import { ResetPassword } from './pages/ResetPassword';
import { CustomerDashboard } from './pages/customer/Dashboard';
import { CustomerOrderPage } from './pages/customer/Order';
import { CustomerOrdersPage } from './pages/customer/Orders';
import { CustomerWalletPage } from './pages/customer/WalletPage';
import { CustomerNotificationsPage } from './pages/customer/Notifications';
import { CustomerProfilePage } from './pages/customer/Profile';
import { CustomerChangePasswordPage } from './pages/customer/Password';
import { useAuth } from './context/AuthContext';
import { AuthLoadingOverlay } from './components/common/LoadingSpinner';

const RootPage: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) return <AuthLoadingOverlay />;
  if (!isAuthenticated && location.pathname === '/') return <CustomerDashboard preview />;
  if (isAuthenticated && user?.role === 'customer') return <CustomerDashboard />;

  return (
    <ProtectedRoute>
      <AdminLayout />
    </ProtectedRoute>
  );
};

const CustomerPreviewRoute: React.FC = () => {
  return <CustomerDashboard preview />;
};

export function App() {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <AuthProvider>
          <Routes>
            {/* Public route */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/landing" element={<Landing />} />
            <Route path="/customer-preview" element={<CustomerPreviewRoute />} />
            <Route path="/customer/orders/new" element={<CustomerOrderPage />} />
            <Route path="/customer/orders" element={<CustomerOrdersPage />} />
            <Route path="/customer/wallet" element={<CustomerWalletPage />} />
            <Route path="/customer/notifications" element={<CustomerNotificationsPage />} />
            <Route path="/customer/profile" element={<CustomerProfilePage />} />
            <Route path="/customer/change-password" element={<CustomerChangePasswordPage />} />

            {/* Protected Admin Portal */}
            <Route
              path="/"
              element={<RootPage />}
            >
              <Route index element={<Dashboard />} />
              <Route path="dashboard" element={<Navigate to="/" replace />} />
              <Route path="orders" element={<Orders />} />
              <Route path="orders/:orderId" element={<OrderDetail />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="profile" element={<Profile />} />
              <Route path="change-password" element={<ChangePassword />} />
              <Route path="notifications" element={<Notifications />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}

export default App;
