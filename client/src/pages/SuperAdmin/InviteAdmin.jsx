import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../api/axios';

export default function InviteAdmin() {
  const [teams, setTeams] = useState([]);
  const [invites, setInvites] = useState([]);
  const [form, setForm] = useState({ email: '', teamId: '' });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [t, i] = await Promise.all([api.get('/api/teams'), api.get('/api/invites')]);
    setTeams(t.data);
    setInvites(i.data);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.teamId) return toast.error('Email and team are required');
    setBusy(true);
    try {
      const { data } = await api.post('/api/invites', form);
      toast.success(
        data.delivered ? 'Invitation email sent' : 'Invite created — copy the link from the list below'
      );
      setForm({ email: '', teamId: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send invite');
    } finally {
      setBusy(false);
    }
  };

  const copy = (link) => {
    navigator.clipboard.writeText(link);
    toast.success('Link copied');
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Onboarding</p>
        <h1 className="font-display text-4xl tracking-wide">INVITE TEAM ANALYST</h1>
      </div>

      <div className="grid lg:grid-cols-[380px_1fr] gap-6">
        <form onSubmit={submit} className="card p-5 h-fit space-y-4">
          <p className="font-semibold text-sm">Send Invitation</p>
          <div>
            <label className="label">Analyst email</label>
            <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="analyst@team.com" />
          </div>
          <div>
            <label className="label">Assign to team</label>
            <select className="input" value={form.teamId} onChange={(e) => setForm({ ...form, teamId: e.target.value })}>
              <option value="">Select team…</option>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>{t.name} ({t.shortCode})</option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 disabled:opacity-50">
            {busy ? 'Sending…' : 'Send Invite'}
          </button>
          <p className="text-xs text-text-muted">
            Link expires in 48 hours. Admin cannot change team, venue, time, or match settings. Every pending
            invite's link stays available in the list — use Copy any time.
          </p>
        </form>

        <div className="card p-5">
          <p className="label mb-4">Invitation Status</p>
          <div className="space-y-2">
            <AnimatePresence>
              {invites.map((inv) => (
                <motion.div
                  key={inv._id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="py-2.5 border-b border-border last:border-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{inv.email}</p>
                      <p className="text-xs text-text-muted">{inv.teamId?.name || '—'}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {inv.inviteStatus === 'pending' && inv.isExpired && (
                        <span className="chip text-danger border-danger/30 bg-danger/10">expired</span>
                      )}
                      {inv.inviteStatus === 'pending' && !inv.isExpired && (
                        <span className="chip text-accent-alt border-accent-alt/30 bg-accent-alt/10">pending</span>
                      )}
                      {inv.inviteStatus === 'accepted' && (
                        <span className="chip text-success border-success/30 bg-success/10">accepted</span>
                      )}
                    </div>
                  </div>
                  {inv.inviteLink && !inv.isExpired && (
                    <div className="flex gap-2 mt-2">
                      <input
                        readOnly
                        className="input font-mono text-xs py-1.5"
                        value={inv.inviteLink}
                        onClick={(e) => e.target.select()}
                      />
                      <button onClick={() => copy(inv.inviteLink)} className="btn-secondary text-xs px-3 shrink-0 py-1.5">
                        Copy
                      </button>
                    </div>
                  )}
                  {inv.inviteStatus === 'pending' && inv.isExpired && (
                    <p className="text-xs text-text-muted mt-1.5">
                      Expired — send a new invite to this email to generate a fresh link.
                    </p>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            {invites.length === 0 && <p className="text-sm text-text-muted">No invitations sent yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
