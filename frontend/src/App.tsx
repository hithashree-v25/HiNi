import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth, getDefaultDashboardPath } from './context/AuthContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';

import { LandingPage } from './pages/public/LandingPage';
import { VendorDirectoryPage } from './pages/public/VendorDirectoryPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

import { IndividualDashboardPage } from './pages/organizer/IndividualDashboardPage';
import { CreateEventPage } from './pages/organizer/CreateEventPage';
import { EventWorkspacePage } from './pages/organizer/EventWorkspacePage';

import { PlannerDashboardPage } from './pages/planner/PlannerDashboardPage';
import { PlannerClientsPage } from './pages/planner/PlannerClientsPage';
import { PlannerProposalsPage } from './pages/planner/PlannerProposalsPage';
import { ProposalPortalPage } from './pages/planner/ProposalPortalPage';

import { VendorDashboardPage } from './pages/vendor/VendorDashboardPage';
import { VendorBookingsPage } from './pages/vendor/VendorBookingsPage';
import { VendorPackagesPage } from './pages/vendor/VendorPackagesPage';
import { VendorAvailabilityPage } from './pages/vendor/VendorAvailabilityPage';

import { GuestInvitationPage } from './pages/guest/GuestInvitationPage';

const GuestOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to={getDefaultDashboardPath(user.role)} replace />;
  return <>{children}</>;
};

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Visitor Experience */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/vendors" element={<VendorDirectoryPage />} />
      <Route
        path="/login"
        element={
          <GuestOnlyRoute>
            <LoginPage />
          </GuestOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnlyRoute>
            <RegisterPage />
          </GuestOnlyRoute>
        }
      />

      {/* Account-free Guest & Client Portals */}
      <Route path="/invitation/:token" element={<GuestInvitationPage />} />
      <Route path="/rsvp/:token" element={<GuestInvitationPage />} />
      <Route path="/proposals/:id" element={<ProposalPortalPage />} />

      {/* Individual Organizer & Shared Event Creation/Workspace */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute allowedRoles={['individual_organizer']}>
            <IndividualDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/events/create"
        element={
          <ProtectedRoute allowedRoles={['individual_organizer', 'professional_planner']}>
            <CreateEventPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/events/:id/:tab?"
        element={
          <ProtectedRoute allowedRoles={['individual_organizer', 'professional_planner']}>
            <EventWorkspacePage />
          </ProtectedRoute>
        }
      />

      {/* Professional Planner Studio */}
      <Route
        path="/planner"
        element={
          <ProtectedRoute allowedRoles={['professional_planner']}>
            <PlannerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/planner/clients"
        element={
          <ProtectedRoute allowedRoles={['professional_planner']}>
            <PlannerClientsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/planner/proposals"
        element={
          <ProtectedRoute allowedRoles={['professional_planner']}>
            <PlannerProposalsPage />
          </ProtectedRoute>
        }
      />

      {/* Vendor Partner Workspace */}
      <Route
        path="/vendor"
        element={
          <ProtectedRoute allowedRoles={['vendor']}>
            <VendorDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vendor/bookings/:bookingId?"
        element={
          <ProtectedRoute allowedRoles={['vendor']}>
            <VendorBookingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vendor/packages"
        element={
          <ProtectedRoute allowedRoles={['vendor']}>
            <VendorPackagesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/vendor/availability"
        element={
          <ProtectedRoute allowedRoles={['vendor']}>
            <VendorAvailabilityPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0B1324',
              color: '#FAF7F0',
              fontSize: '13px',
            },
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
