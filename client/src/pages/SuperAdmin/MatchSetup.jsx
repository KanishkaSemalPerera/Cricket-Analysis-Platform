import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const OVERS_LOCK = { T20: 20, ODI: 50 };

export default function MatchSetup() {
  const [teams, setTeams] = useState([]);
  const [venues, setVenues] = useState([]);
  const [matches, setMatches] = useState([]);
  const [form, setForm] = useState({
    matchType: 'T20',
    totalOvers: 20,
    team1Id: '',
    team2Id: '',
    venueId: '',
    scheduledAt: '',
  });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [t, v, m] = await Promise.all([api.get('/api/teams'), api.get('/api/venues'), api.get('/api/matches')]);
    setTeams(t.data);
    setVenues(v.data);
    setMatches(m.data);
  };

  useEffect(() => {
    load();
  }, []);

  const onTypeChange = (matchType) => {
    setForm({ ...form, matchType, totalOvers: OVERS_LOCK[matchType] || 90 });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.team1Id || !form.team2Id || !form.venueId || !form.scheduledAt) return toast.error('All fields are required');
    if (form.team1Id === form.team2Id) return toast.error('Select two different teams');
    setBusy(true);
    try {
      await api.post('/api/matches', form);
      toast.success('Match scheduled');
      setForm({ matchType: 'T20', totalOvers: 20, team1Id: '', team2Id: '', venueId: '', scheduledAt: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to schedule match');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Fixtures</p>
        <h1 className="font-display text-4xl tracking-wide">MATCH SETUP</h1>
      </div>

      <div className="grid lg:grid-cols-[380px_1fr] gap-6">
        <form onSubmit={submit} className="card p-5 h-fit space-y-4">
          <p className="font-semibold text-sm">Schedule Match</p>

          <div>
            <label className="label">Match type</label>
            <div className="grid grid-cols-3 gap-2">
              {['T20', 'ODI', 'Test'].map((mt) => (
                <button
                  type="button"
                  key={mt}
                  onClick={() => onTypeChange(mt)}
                  className={`py-2 rounded-lg text-sm font-semibold border transition-colors ${
                    form.matchType === mt ? 'bg-accent/10 border-accent text-accent' : 'border-border text-text-muted hover:text-text-primary'
                  }`}
                >
                  {mt}
                </button>
              ))}
            </div>
          </div>

          {form.matchType === 'Test' ? (
            <div>
              <label className="label">Daily overs (max 1000)</label>
              <input
                className="input"
                type="number"
                min={1}
                max={1000}
                value={form.totalOvers}
                onChange={(e) => setForm({ ...form, totalOvers: Math.min(1000, Number(e.target.value)) })}
              />
            </div>
          ) : (
            <div>
              <label className="label">Overs</label>
              <input className="input opacity-60" disabled value={`${form.totalOvers} overs (locked)`} />
            </div>
          )}

          <div>
            <label className="label">Team 1</label>
            <select className="input" value={form.team1Id} onChange={(e) => setForm({ ...form, team1Id: e.target.value })}>
              <option value="">Select team…</option>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>{t.name} ({t.shortCode})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Team 2</label>
            <select className="input" value={form.team2Id} onChange={(e) => setForm({ ...form, team2Id: e.target.value })}>
              <option value="">Select team…</option>
              {teams.map((t) => (
                <option key={t._id} value={t._id}>{t.name} ({t.shortCode})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Venue</label>
            <select className="input" value={form.venueId} onChange={(e) => setForm({ ...form, venueId: e.target.value })}>
              <option value="">Select venue…</option>
              {venues.map((v) => (
                <option key={v._id} value={v._id}>{v.name}, {v.city}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Date &amp; time</label>
            <input className="input" type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} />
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 disabled:opacity-50">
            {busy ? 'Scheduling…' : 'Schedule Match'}
          </button>
        </form>

        <div className="space-y-3">
          <AnimatePresence>
            {matches.map((m) => (
              <motion.div key={m._id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-center w-14">
                    <p className="font-display text-lg leading-none">{m.matchType}</p>
                    <p className="text-[10px] text-text-muted">{m.totalOvers} ov</p>
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{m.team1Id?.shortCode} vs {m.team2Id?.shortCode}</p>
                    <p className="text-xs text-text-muted">{m.venueId?.name} · {new Date(m.scheduledAt).toLocaleString()}</p>
                  </div>
                </div>
                <span
                  className={`chip ${
                    m.status === 'live' ? 'text-danger border-danger/30 bg-danger/10' :
                    m.status === 'completed' ? 'text-text-muted border-border bg-surface2' :
                    'text-accent-alt border-accent-alt/30 bg-accent-alt/10'
                  }`}
                >
                  {m.status}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
          {matches.length === 0 && <p className="text-sm text-text-muted">No matches scheduled yet.</p>}
        </div>
      </div>
    </div>
  );
}
