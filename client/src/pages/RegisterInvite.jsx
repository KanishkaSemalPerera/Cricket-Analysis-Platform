import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function RegisterInvite() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const { registerViaInvite } = useAuth();

  const [state, setState] = useState('checking'); // checking | valid | invalid
  const [invite, setInvite] = useState(null);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      setState('invalid');
      return;
    }
    api
      .get(`/api/auth/verify-invite/${token}`)
      .then(({ data }) => {
        setInvite(data);
        if (data.purpose === 'player-invite' && data.playerName) setName(data.playerName);
        setState('valid');
      })
      .catch(() => setState('invalid'));
  }, [token]);

  const isPlayerInvite = invite?.purpose === 'player-invite';

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return toast.error('Passwords do not match');
    if (password.length < 8) return toast.error('Password must be at least 8 characters');
    setBusy(true);
    try {
      const user = await registerViaInvite(token, name, password);
      toast.success('Account created');
      navigate(user.role === 'player' ? '/player' : '/admin', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm card p-8">
        {state === 'checking' && (
          <div className="text-center py-8">
            <div className="w-8 h-8 mx-auto rounded-full border-2 border-accent/30 border-t-accent animate-spin mb-4" />
            <p className="text-text-muted text-sm">Verifying invitation…</p>
          </div>
        )}

        {state === 'invalid' && (
          <div className="text-center py-6">
            <div className="w-12 h-12 mx-auto rounded-full bg-danger/10 border border-danger/30 flex items-center justify-center mb-4">
              <span className="text-danger text-xl">!</span>
            </div>
            <h2 className="font-display text-2xl mb-1">Invalid or expired link</h2>
            <p className="text-text-muted text-sm">Ask your Super Admin to send a new invitation.</p>
          </div>
        )}

        {state === 'valid' && (
          <>
            <p className="text-accent-alt text-xs uppercase tracking-[0.3em] mb-1">
              {isPlayerInvite ? 'Player Profile Invitation' : 'Team Analyst Invitation'}
            </p>
            <h1 className="font-display text-3xl tracking-wide mb-1">
              {isPlayerInvite ? `JOIN AS ${invite.playerName?.toUpperCase()}` : `JOIN ${invite.teamName?.toUpperCase()}`}
            </h1>
            <p className="text-text-muted text-sm mb-6">
              {isPlayerInvite ? `${invite.teamName} · ${invite.email}` : invite.email}
            </p>

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="label">Display name</label>
                <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
              </div>
              <div>
                <label className="label">Password</label>
                <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min. 8 characters" />
              </div>
              <div>
                <label className="label">Confirm password</label>
                <input className="input" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 mt-2 disabled:opacity-50">
                {busy ? 'Creating account…' : 'Create account & continue'}
              </button>
            </form>
          </>
        )}
      </motion.div>
    </div>
  );
}
