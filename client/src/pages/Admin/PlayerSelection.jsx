import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import PlayerCard from '../../components/PlayerCard';

export default function PlayerSelection() {
  const { matchId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [match, setMatch] = useState(null);
  const [players, setPlayers] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: m } = await api.get(`/api/matches/${matchId}`);
      setMatch(m);
      const mySide = m.team1Id._id === user.teamId ? 'team1' : 'team2';
      const teamId = mySide === 'team1' ? m.team1Id._id : m.team2Id._id;
      const existing = mySide === 'team1' ? m.playing11Team1 : m.playing11Team2;
      const { data: p } = await api.get(`/api/teams/${teamId}/players`);
      setPlayers(p);
      setSelected(new Set(existing.map((pl) => pl._id || pl)));
      setLoading(false);
    })();
  }, [matchId, user.teamId]);

  const toggle = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < 11) next.add(id);
      else toast.error('Playing XI already has 11 players');
      return next;
    });
  };

  const save = async () => {
    if (selected.size !== 11) return toast.error('Select exactly 11 players');
    setBusy(true);
    try {
      await api.patch(`/api/matches/${matchId}/playing11`, { playerIds: [...selected] });
      toast.success('Playing XI saved');
      navigate('/admin');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save Playing XI');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="p-8 text-text-muted text-sm">Loading…</div>;

  return (
    <div className="p-8 max-w-5xl mx-auto pb-28">
      <div className="mb-6">
        <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Match Preparation</p>
        <h1 className="font-display text-4xl tracking-wide">SELECT PLAYING XI</h1>
        <p className="text-text-muted text-sm mt-1">Choose exactly 11 players from your 15-player squad.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {players.map((p) => (
          <PlayerCard key={p._id} player={p} selected={selected.has(p._id)} onClick={() => toggle(p._id)} />
        ))}
      </div>

      <motion.div
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        className="fixed bottom-0 left-60 right-0 border-t border-border bg-surface/95 backdrop-blur-sm px-8 py-4 flex items-center justify-between"
      >
        <p className="font-display text-2xl tracking-wide">
          {selected.size}<span className="text-text-muted">/11 SELECTED</span>
        </p>
        <button onClick={save} disabled={selected.size !== 11 || busy} className="btn-primary px-8 py-2.5 disabled:opacity-40">
          {busy ? 'Saving…' : 'Save Playing XI'}
        </button>
      </motion.div>
    </div>
  );
}
