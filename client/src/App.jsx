import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { MatchProvider } from './context/MatchContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

import Login from './pages/Login';
import RegisterInvite from './pages/RegisterInvite';

import SADashboard from './pages/SuperAdmin/Dashboard';
import TeamManagement from './pages/SuperAdmin/TeamManagement';
import PlayerManagement from './pages/SuperAdmin/PlayerManagement';
import VenueManagement from './pages/SuperAdmin/VenueManagement';
import MatchSetup from './pages/SuperAdmin/MatchSetup';
import InviteAdmin from './pages/SuperAdmin/InviteAdmin';

import MatchPrep from './pages/Admin/MatchPrep';
import PlayerSelection from './pages/Admin/PlayerSelection';
import TossSetup from './pages/Admin/TossSetup';
import LiveAnalysis from './pages/Admin/LiveAnalysis';
import TeamRoster from './pages/Admin/TeamRoster';
import Reports from './pages/Admin/Reports';

import PlayerProfile from './pages/Player/PlayerProfile';

import BattingReport from './pages/Reports/BattingReport';
import BowlingReport from './pages/Reports/BowlingReport';
import MatchSummary from './pages/Reports/MatchSummary';

const ROLE_HOME = { superadmin: '/superadmin', admin: '/admin', player: '/player' };

function RoleHome() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;
}

function Shell({ children }) {
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <MatchProvider>
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background: '#111827', color: '#F1F5F9', border: '1px solid #1F2937', fontSize: '13px' },
              success: { iconTheme: { primary: '#10B981', secondary: '#0A0E17' } },
              error: { iconTheme: { primary: '#EF4444', secondary: '#0A0E17' } },
            }}
          />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/invite" element={<RegisterInvite />} />
            <Route path="/register-invite" element={<RegisterInvite />} />
            <Route path="/" element={<RoleHome />} />

            <Route
              path="/superadmin"
              element={
                <ProtectedRoute roles={['superadmin']}>
                  <Shell><SADashboard /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/superadmin/teams"
              element={
                <ProtectedRoute roles={['superadmin']}>
                  <Shell><TeamManagement /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/superadmin/teams/:teamId/players"
              element={
                <ProtectedRoute roles={['superadmin']}>
                  <Shell><PlayerManagement /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/superadmin/venues"
              element={
                <ProtectedRoute roles={['superadmin']}>
                  <Shell><VenueManagement /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/superadmin/matches/new"
              element={
                <ProtectedRoute roles={['superadmin']}>
                  <Shell><MatchSetup /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/superadmin/invite"
              element={
                <ProtectedRoute roles={['superadmin']}>
                  <Shell><InviteAdmin /></Shell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['admin']}>
                  <Shell><MatchPrep /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/playing-xi/:matchId"
              element={
                <ProtectedRoute roles={['admin']}>
                  <Shell><PlayerSelection /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/toss/:matchId"
              element={
                <ProtectedRoute roles={['admin']}>
                  <Shell><TossSetup /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/live/:matchId"
              element={
                <ProtectedRoute roles={['admin']}>
                  <LiveAnalysis />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/roster"
              element={
                <ProtectedRoute roles={['admin']}>
                  <Shell><TeamRoster /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute roles={['admin']}>
                  <Shell><Reports /></Shell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/player"
              element={
                <ProtectedRoute roles={['player']}>
                  <Shell><PlayerProfile /></Shell>
                </ProtectedRoute>
              }
            />

            <Route
              path="/reports/match/:matchId"
              element={
                <ProtectedRoute roles={['superadmin', 'admin', 'player']}>
                  <Shell><MatchSummary /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports/batting/:matchId/:playerId"
              element={
                <ProtectedRoute roles={['superadmin', 'admin']}>
                  <Shell><BattingReport /></Shell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports/bowling/:matchId/:playerId"
              element={
                <ProtectedRoute roles={['superadmin', 'admin']}>
                  <Shell><BowlingReport /></Shell>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </MatchProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
