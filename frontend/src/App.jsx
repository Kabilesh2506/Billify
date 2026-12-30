import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './i18n/LanguageContext';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ProductMaster from './pages/ProductMaster';
import StockManagement from './pages/StockManagement';
import BarcodeManagement from './pages/BarcodeManagement';
import Billing from './pages/Billing';
import ReturnExchange from './pages/ReturnExchange';
import SalesHistory from './pages/SalesHistory';
import Reports from './pages/Reports';
import UserManagement from './pages/UserManagement';
import Settings from './pages/Settings';

// Layout Wrapper for authenticated pages
const AppLayout = ({ children }) => {
  return (
    <div className="flex min-h-screen bg-cream-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        <Navbar />
        <main className="flex-grow">
          {children}
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <LanguageProvider>
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Login Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected Routes */}
          <Route path="/" element={
            <ProtectedRoute allowedRoles={['Admin', 'Cashier']}>
              <AppLayout>
                <Dashboard />
              </AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/billing" element={
            <ProtectedRoute allowedRoles={['Admin', 'Cashier']}>
              <AppLayout>
                <Billing />
              </AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/products" element={
            <ProtectedRoute allowedRoles={['Admin', 'Cashier']}>
              <AppLayout>
                <ProductMaster />
              </AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/stock" element={
            <ProtectedRoute allowedRoles={['Admin']}>
              <AppLayout>
                <StockManagement />
              </AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/barcodes" element={
            <ProtectedRoute allowedRoles={['Admin', 'Cashier']}>
              <AppLayout>
                <BarcodeManagement />
              </AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/returns" element={
            <ProtectedRoute allowedRoles={['Admin', 'Cashier']}>
              <AppLayout>
                <ReturnExchange />
              </AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/history" element={
            <ProtectedRoute allowedRoles={['Admin', 'Cashier']}>
              <AppLayout>
                <SalesHistory />
              </AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/reports" element={
            <ProtectedRoute allowedRoles={['Admin', 'Cashier']}>
              <AppLayout>
                <Reports />
              </AppLayout>
            </ProtectedRoute>
          } />

          {/* Admin Exclusive Routes */}
          <Route path="/users" element={
            <ProtectedRoute allowedRoles={['Admin']}>
              <AppLayout>
                <UserManagement />
              </AppLayout>
            </ProtectedRoute>
          } />

          <Route path="/settings" element={
            <ProtectedRoute allowedRoles={['Admin']}>
              <AppLayout>
                <Settings />
              </AppLayout>
            </ProtectedRoute>
          } />

          {/* Catch-all Redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
