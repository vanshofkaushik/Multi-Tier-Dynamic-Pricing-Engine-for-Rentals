import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ToastContainer from './components/ToastContainer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/auth/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';

import CustomerDashboardPage from './pages/customer/CustomerDashboardPage';
import PropertiesPage from './pages/customer/PropertiesPage';
import PropertyDetailsPage from './pages/customer/PropertyDetailsPage';
import BookingPage from './pages/customer/BookingPage';
import MyBookingsPage from './pages/customer/MyBookingsPage';

import OwnerDashboardPage from './pages/owner/OwnerDashboardPage';
import OwnerPropertiesPage from './pages/owner/OwnerPropertiesPage';
import OwnerBookingsPage from './pages/owner/OwnerBookingsPage';
import OwnerPricingPage from './pages/owner/OwnerPricingPage';
import OwnerPriceHistoryPage from './pages/owner/OwnerPriceHistoryPage';
import OwnerAnalyticsPage from './pages/owner/OwnerAnalyticsPage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Public / Auth Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/index.html" element={<Navigate to="/" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/login.html" element={<Navigate to="/login" replace />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/register.html" element={<Navigate to="/register" replace />} />

            {/* Customer Protected Routes */}
            <Route
              path="/customer/dashboard"
              element={
                <ProtectedRoute requiredRole="customer">
                  <CustomerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/properties"
              element={
                <ProtectedRoute requiredRole="customer">
                  <PropertiesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/property-details"
              element={
                <ProtectedRoute requiredRole="customer">
                  <PropertyDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/booking"
              element={
                <ProtectedRoute requiredRole="customer">
                  <BookingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/customer/my-bookings"
              element={
                <ProtectedRoute requiredRole="customer">
                  <MyBookingsPage />
                </ProtectedRoute>
              }
            />

            {/* Owner Protected Routes */}
            <Route
              path="/owner/dashboard"
              element={
                <ProtectedRoute requiredRole="owner">
                  <OwnerDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/properties"
              element={
                <ProtectedRoute requiredRole="owner">
                  <OwnerPropertiesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/bookings"
              element={
                <ProtectedRoute requiredRole="owner">
                  <OwnerBookingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/pricing"
              element={
                <ProtectedRoute requiredRole="owner">
                  <OwnerPricingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/price-history"
              element={
                <ProtectedRoute requiredRole="owner">
                  <OwnerPriceHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/owner/analytics"
              element={
                <ProtectedRoute requiredRole="owner">
                  <OwnerAnalyticsPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
