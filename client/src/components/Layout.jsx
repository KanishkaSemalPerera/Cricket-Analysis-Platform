import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useSocketContext } from '../context/SocketContext';

const superAdminNav = [
  { to: '/superadmin', label: 'Overview', end: true },
  { to: '/superadmin/teams', label: 'Teams' },
  { to: '/superadmin/venues', label: 'Venues' },
  { to: '/superadmin/matches/new', label: 'Match Setup' },
  { to: '/superadmin/invite', label: 'Invite Analyst' },
];

const adminNav = [
  { to: '/admin', label: 'My Match', end: true },
  { to: '/admin/roster', label: 'Team Roster' },
  { to: '/admin/reports', label: 'Reports' },
];

const playerNav = [{ to: '/player', label: 'My Profile', end: true }];

const NAV_BY_ROLE = { superadmin: superAdminNav, admin: adminNav, player: playerNav };

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { connected } = useSocketContext();
  const navigate = useNavigate();
  const nav = NAV_BY_ROLE[user?.role] || [];

  return (
    <div className="min-h-screen flex">
      <aside className="w-60 shrink-0 border-r border-border bg-surface/60 backdrop-blur-sm flex flex-col">
        <div className="px-5 py-6 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-accent/15 border border-accent/30 flex items-center justify-center">
              <span className="font-display text-accent text-lg leading-none">C</span>
            </div>
            <div>
              <p className="font-display text-xl leading-none tracking-wide">CRICKET ANALYSIS</p>
              <p className="text-[10px] text-text-muted uppercase tracking-widest mt-0.5">Platform</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'bg-accent/10 text-accent border border-accent/30' : 'text-text-muted hover:text-text-primary hover:bg-surface2'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-4 border-t border-border">
          <div className="flex items-center gap-2 mb-3">
            <motion.span
              className={`w-2 h-2 rounded-full ${connected ? 'bg-success' : 'bg-danger'}`}
              animate={connected ? { opacity: [1, 0.4, 1] } : {}}
              transition={{ repeat: Infinity, duration: 1.6 }}
            />
            <span className="text-xs text-text-muted">{connected ? 'Live sync connected' : 'Offline'}</span>
          </div>
          <p className="text-sm font-semibold truncate">{user?.name}</p>
          <p className="text-xs text-text-muted uppercase tracking-wide">{user?.role}</p>
          <button
            onClick={async () => {
              await logout();
              navigate('/login');
            }}
            className="mt-3 w-full btn-secondary text-xs py-1.5"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
