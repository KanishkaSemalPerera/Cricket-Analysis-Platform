import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useActiveMatch } from '../../context/MatchContext';

export default function TossSetup() {
  const { matchId } = useParams();
  const navigate = useNavigate();
  const { selectMatch } = useActiveMatch();
  const [match, setMatch] = useState(null);
  const [tossWinner, setTossWinner] = useState('');
  const [tossChoice, setTossChoice] = useState('');
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);

  const load = async () => {
    const { data } = await api.get(`/api/matches/${matchId}`);
    setMatch(data);
    setTossWinner(data.tossWinner?._id || data.tossWinner || '');
    setTossChoice(data.tossChoice || '');
  };

  useEffect(() => {
    load();
  }, [matchId]);

  if (!match) return <div className="p-8 text-text-muted text-sm">Loading…</div>;

  const xi1Ready = match.playing11Team1.length === 11;
  const xi2Ready = match.playing11Team2.length === 11;
  const bothXIReady = xi1Ready && xi2Ready;
  const tossReady = !!match.tossChoice;

  const saveToss = async () => {
    if (!tossWinner || !tossChoice) return toast.error('Select toss winner and choice');
    setBusy(true);
    try {
      const { data } = await api.patch(`/api/matches/${matchId}/toss`, { tossWinner, tossChoice });
      setMatch(data);
      toast.success('Toss recorded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record toss');
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    setStarting(true);
    try {
      await api.post(`/api/matches/${matchId}/start`);
      toast.success('Match is live');
      selectMatch(matchId);
      navigate(`/admin/live/${matchId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start match');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <Link to="/admin" className="text-xs text-text-muted hover:text-accent">← Back</Link>
      <div className="mb-8 mt-2">
        <p className="text-accent-alt text-xs uppercase tracking-[0.3em] mb-1">Match Start</p>
        <h1 className="font-display text-4xl tracking-wide">TOSS &amp; KICKOFF</h1>
        <p className="text-text-muted text-sm mt-1">
          {match.team1Id.name} vs {match.team2Id.name} · {match.matchType} · {match.totalOvers} overs
        </p>
      </div>

      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-6 mb-4">
        <p className="font-semibold text-sm mb-4">Toss Result</p>
        <div className="mb-4">
          <label className="label">Toss won by</label>
          <div className="grid grid-cols-2 gap-2">
            {[match.team1Id, match.team2Id].map((t) => (
              <button
                key={t._id}
                onClick={() => setTossWinner(t._id)}
                className={`py-3 rounded-lg border text-sm font-semibold transition-colors ${
                  tossWinner === t._id ? 'bg-accent-alt/10 border-accent-alt text-accent-alt' : 'border-border text-text-muted hover:text-text-primary'
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>
        <div className="mb-5">
          <label className="label">Elected to</label>
          <div className="grid grid-cols-2 gap-2">
            {['bat', 'field'].map((c) => (
              <button
                key={c}
                onClick={() => setTossChoice(c)}
                className={`py-3 rounded-lg border text-sm font-semibold uppercase tracking-wide transition-colors ${
                  tossChoice === c ? 'bg-accent-alt/10 border-accent-alt text-accent-alt' : 'border-border text-text-muted hover:text-text-primary'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <button onClick={saveToss} disabled={busy} className="btn-secondary w-full py-2.5 disabled:opacity-50">
          {busy ? 'Saving…' : 'Record Toss'}
        </button>
      </motion.div>

      <div className="card p-6 mb-6 space-y-2">
        <p className="font-semibold text-sm mb-2">Pre-flight Checklist</p>
        <Check label={`${match.team1Id.shortCode} Playing XI`} ok={xi1Ready} />
        <Check label={`${match.team2Id.shortCode} Playing XI`} ok={xi2Ready} />
        <Check label="Toss recorded" ok={tossReady} />
      </div>

      <button
        onClick={start}
        disabled={!bothXIReady || !tossReady || starting}
        className="btn-primary w-full py-3.5 text-base disabled:opacity-40"
      >
        {starting ? 'Starting…' : 'Start Match'}
      </button>
    </div>
  );
}

function Check({ label, ok }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${ok ? 'bg-success text-bg' : 'bg-surface2 text-text-muted border border-border'}`}>
        {ok ? '✓' : ''}
      </span>
      <span className={ok ? 'text-text-primary' : 'text-text-muted'}>{label}</span>
    </div>
  );
}
