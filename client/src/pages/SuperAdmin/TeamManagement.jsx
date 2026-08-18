import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const PRESET_COLORS = ['#22D3EE', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', '#EC4899'];

export default function TeamManagement() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', shortCode: '', logoUrl: '', colorHex: PRESET_COLORS[0] });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await api.get('/api/teams');
    setTeams(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.shortCode) return toast.error('Name and short code are required');
    setBusy(true);
    try {
      await api.post('/api/teams', form);
      toast.success('Team created');
      setForm({ name: '', shortCode: '', logoUrl: '', colorHex: PRESET_COLORS[0] });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create team');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this team and all its players?')) return;
    await api.delete(`/api/teams/${id}`);
    toast.success('Team deleted');
    load();
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Roster Management</p>
        <h1 className="font-display text-4xl tracking-wide">TEAMS</h1>
      </div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-6">
        <form onSubmit={submit} className="card p-5 h-fit space-y-4">
          <p className="font-semibold text-sm">Create Team</p>
          <div>
            <label className="label">Team name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Northside Strikers" />
          </div>
          <div>
            <label className="label">Short code</label>
            <input
              className="input uppercase"
              maxLength={5}
              value={form.shortCode}
              onChange={(e) => setForm({ ...form, shortCode: e.target.value.toUpperCase() })}
              placeholder="NST"
            />
          </div>
          <div>
            <label className="label">Logo URL (optional)</label>
            <input className="input" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} placeholder="https://…" />
          </div>
          <div>
            <label className="label">Team color</label>
            <div className="flex gap-2">
              {PRESET_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setForm({ ...form, colorHex: c })}
                  className="w-7 h-7 rounded-full border-2"
                  style={{ background: c, borderColor: form.colorHex === c ? '#F1F5F9' : 'transparent' }}
                />
              ))}
            </div>
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 disabled:opacity-50">
            {busy ? 'Creating…' : 'Create Team'}
          </button>
        </form>

        <div>
          {loading ? (
            <p className="text-text-muted text-sm">Loading…</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              <AnimatePresence>
                {teams.map((t) => (
                  <motion.div
                    key={t._id}
                    layout
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    className="card p-5"
                    style={{ borderTop: `3px solid ${t.colorHex}` }}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-display text-2xl tracking-wide">{t.name}</p>
                        <p className="text-xs font-mono text-text-muted">{t.shortCode}</p>
                      </div>
                      <span className="chip border-border text-text-muted">{t.playerCount}/15</span>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Link to={`/superadmin/teams/${t._id}/players`} className="btn-secondary text-xs py-1.5 flex-1">
                        Manage Squad
                      </Link>
                      <button onClick={() => remove(t._id)} className="btn-danger text-xs py-1.5 px-3">
                        Delete
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              {teams.length === 0 && <p className="text-sm text-text-muted">No teams yet — create one to get started.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
