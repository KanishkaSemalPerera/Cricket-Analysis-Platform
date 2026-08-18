import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../api/axios';

const PITCH_COLOR = {
  pace: 'text-danger border-danger/30 bg-danger/10',
  spin: 'text-accent-alt border-accent-alt/30 bg-accent-alt/10',
  balanced: 'text-success border-success/30 bg-success/10',
};

export default function VenueManagement() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ name: '', city: '', country: '', pitchType: 'balanced' });
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data } = await api.get('/api/venues');
    setVenues(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.city || !form.country) return toast.error('Name, city and country are required');
    setBusy(true);
    try {
      await api.post('/api/venues', form);
      toast.success('Venue added');
      setForm({ name: '', city: '', country: '', pitchType: 'balanced' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add venue');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this venue?')) return;
    await api.delete(`/api/venues/${id}`);
    toast.success('Venue deleted');
    load();
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Grounds</p>
        <h1 className="font-display text-4xl tracking-wide">VENUES</h1>
      </div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-6">
        <form onSubmit={submit} className="card p-5 h-fit space-y-4">
          <p className="font-semibold text-sm">Add Venue</p>
          <div>
            <label className="label">Venue name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Riverside Oval" />
          </div>
          <div>
            <label className="label">City</label>
            <input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <label className="label">Country</label>
            <input className="input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} />
          </div>
          <div>
            <label className="label">Pitch type</label>
            <select className="input" value={form.pitchType} onChange={(e) => setForm({ ...form, pitchType: e.target.value })}>
              <option value="pace">Pace-friendly</option>
              <option value="spin">Spin-friendly</option>
              <option value="balanced">Balanced</option>
            </select>
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full py-2.5 disabled:opacity-50">
            {busy ? 'Adding…' : 'Add Venue'}
          </button>
        </form>

        <div>
          {loading ? (
            <p className="text-text-muted text-sm">Loading…</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              <AnimatePresence>
                {venues.map((v) => (
                  <motion.div key={v._id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="card p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-display text-2xl tracking-wide">{v.name}</p>
                        <p className="text-xs text-text-muted">{v.city}, {v.country}</p>
                      </div>
                      <span className={`chip ${PITCH_COLOR[v.pitchType]}`}>{v.pitchType}</span>
                    </div>
                    <button onClick={() => remove(v._id)} className="btn-danger text-xs py-1.5 w-full mt-4">
                      Delete
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {venues.length === 0 && <p className="text-sm text-text-muted">No venues added yet.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
