import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import PlayerCard from '../../components/PlayerCard';
import { BATTING_STYLES, BOWLING_STYLES } from '../../lib/playerStyles';

const ROLES = ['batsman', 'bowler', 'allrounder', 'wk'];

const DEFAULT_FORM = { name: '', jerseyNumber: '', role: 'batsman', battingStyle: 'right-hand', bowlingStyle: '' };

export default function PlayerManagement() {
  const { teamId } = useParams();
  const [team, setTeam] = useState(null);
  const [players, setPlayers] = useState([]);
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);

  const [invitingId, setInvitingId] = useState(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);

  const load = async () => {
    const [t, p, i] = await Promise.all([
      api.get(`/api/teams/${teamId}`),
      api.get(`/api/teams/${teamId}/players`),
      api.get('/api/invites'),
    ]);
    setTeam(t.data);
    setPlayers(p.data);
    setInvites(i.data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [teamId]);

  const inviteFor = (playerId) => invites.find((inv) => inv.playerId?._id === playerId);

  const sendPlayerInvite = async (playerId) => {
    if (!inviteEmail.trim()) return toast.error('Enter an email');
    setInviteBusy(true);
    try {
      await api.post('/api/invites', { email: inviteEmail.trim(), playerId });
      toast.success('Invite sent');
      setInvitingId(null);
      setInviteEmail('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send invite');
    } finally {
      setInviteBusy(false);
    }
  };

  const copyLink = (link) => {
    navigator.clipboard.writeText(link);
    toast.success('Link copied');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name || form.jerseyNumber === '') return toast.error('Name and jersey number are required');
    if (players.length >= 15) return toast.error('Squad already has 15 players');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('jerseyNumber', form.jerseyNumber);
      fd.append('role', form.role);
      fd.append('battingStyle', form.battingStyle);
      fd.append('bowlingStyle', form.role === 'batsman' ? '' : form.bowlingStyle);
      if (photo) fd.append('photo', photo);
      await api.post(`/api/teams/${teamId}/players`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Player added');
      setForm(DEFAULT_FORM);
      setPhoto(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add player');
    } finally {
      setBusy(false);
    }
  };

  const remove = async (playerId) => {
    if (!confirm('Remove this player from the squad?')) return;
    await api.delete(`/api/teams/players/${playerId}`);
    toast.success('Player removed');
    load();
  };

  if (loading) return <div className="p-8 text-text-muted text-sm">Loading…</div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <Link to="/superadmin/teams" className="text-xs text-text-muted hover:text-accent">← Back to teams</Link>
      <div className="mb-8 mt-2 flex items-center justify-between">
        <div>
          <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Squad</p>
          <h1 className="font-display text-4xl tracking-wide">{team?.name?.toUpperCase()}</h1>
        </div>
        <span className="chip border-border text-text-muted text-sm">{players.length}/15 players</span>
      </div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-6">
        <form onSubmit={submit} className="card p-5 h-fit space-y-4">
          <p className="font-semibold text-sm">Add Player</p>
          <div>
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Player name" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Jersey #</label>
              <input
                className="input"
                type="number"
                min="0"
                max="99"
                value={form.jerseyNumber}
                onChange={(e) => setForm({ ...form, jerseyNumber: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Role</label>
              <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Batting Style</label>
              <select className="input" value={form.battingStyle} onChange={(e) => setForm({ ...form, battingStyle: e.target.value })}>
                {BATTING_STYLES.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </div>
            {form.role !== 'batsman' && (
              <div>
                <label className="label">Bowling Specialization</label>
                <select className="input" value={form.bowlingStyle} onChange={(e) => setForm({ ...form, bowlingStyle: e.target.value })}>
                  {BOWLING_STYLES.map((b) => (
                    <option key={b.value} value={b.value}>{b.label}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div>
            <label className="label">Photo (optional)</label>
            <input className="input" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
          </div>
          <button type="submit" disabled={busy || players.length >= 15} className="btn-primary w-full py-2.5 disabled:opacity-50">
            {busy ? 'Adding…' : players.length >= 15 ? 'Squad full' : 'Add Player'}
          </button>
        </form>

        <div className="grid sm:grid-cols-2 gap-3">
          <AnimatePresence>
            {players.map((p) => {
              const invite = inviteFor(p._id);
              return (
                <motion.div key={p._id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-1.5">
                  <PlayerCard
                    player={p}
                    right={
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          remove(p._id);
                        }}
                        className="text-text-muted hover:text-danger text-xs ml-2"
                      >
                        ✕
                      </button>
                    }
                  />

                  {invite?.inviteStatus === 'accepted' ? (
                    <p className="text-[11px] text-success px-1">● Portal linked</p>
                  ) : invite?.inviteStatus === 'pending' && !invite.isExpired ? (
                    <div className="px-1">
                      <p className="text-[11px] text-accent-alt mb-1">● Invite pending — {invite.email}</p>
                      <div className="flex gap-1.5">
                        <input readOnly className="input text-[10px] py-1 font-mono" value={invite.inviteLink} onClick={(e) => e.target.select()} />
                        <button onClick={() => copyLink(invite.inviteLink)} className="btn-secondary text-[10px] px-2 py-1 shrink-0">Copy</button>
                      </div>
                    </div>
                  ) : invite?.inviteStatus === 'pending' && invite.isExpired ? (
                    <p className="text-[11px] text-danger px-1">● Invite expired — resend below</p>
                  ) : null}

                  {(!invite || invite.inviteStatus !== 'accepted') && (
                    invitingId === p._id ? (
                      <div className="flex gap-1.5 px-1">
                        <input
                          className="input text-xs py-1.5"
                          type="email"
                          placeholder="player@email.com"
                          value={inviteEmail}
                          onChange={(e) => setInviteEmail(e.target.value)}
                        />
                        <button
                          onClick={() => sendPlayerInvite(p._id)}
                          disabled={inviteBusy}
                          className="btn-primary text-[10px] px-2.5 py-1.5 shrink-0 disabled:opacity-50"
                        >
                          Send
                        </button>
                        <button onClick={() => setInvitingId(null)} className="text-text-muted text-xs px-1">✕</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setInvitingId(p._id);
                          setInviteEmail('');
                        }}
                        className="text-[11px] text-text-muted hover:text-accent px-1"
                      >
                        {invite?.isExpired ? 'Resend player portal invite →' : 'Invite to player portal →'}
                      </button>
                    )
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
          {players.length === 0 && <p className="text-sm text-text-muted">No players added yet.</p>}
        </div>
      </div>
    </div>
  );
}
