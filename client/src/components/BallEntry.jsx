import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import WagonWheel from './WagonWheel';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

const SHOT_TYPES = ['drive', 'pull', 'hook', 'cut', 'sweep', 'glance', 'defend', 'leave', 'flick', 'loft', 'slog', 'reverse'];
const FOOTWORK = ['front', 'back', 'static'];
const TIMING = ['early', 'good', 'late'];
const DELIVERY_TYPES = ['seam', 'swing', 'spin', 'googly', 'yorker', 'bouncer', 'slower', 'fullToss'];
const LINES = ['off-stump', 'middle', 'leg', 'wide-off', 'wide-leg'];
const LENGTHS = ['full', 'good', 'short', 'halfVolley', 'yorker'];
const WICKET_TYPES = ['bowled', 'caught', 'lbw', 'runout', 'stumped', 'hitwicket'];
const EXTRAS = ['wide', 'noball', 'bye', 'legbye'];

function Chip({ active, onClick, children, color = 'accent' }) {
  const colorMap = {
    accent: active ? 'bg-accent/15 border-accent text-accent' : 'border-border text-text-muted hover:text-text-primary hover:border-accent/40',
    amber: active ? 'bg-accent-alt/15 border-accent-alt text-accent-alt' : 'border-border text-text-muted hover:text-text-primary hover:border-accent-alt/40',
    danger: active ? 'bg-danger/15 border-danger text-danger' : 'border-border text-text-muted hover:text-text-primary hover:border-danger/40',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold capitalize transition-colors ${colorMap[color]}`}
    >
      {children}
    </button>
  );
}

const initialForm = {
  batsmanId: '', nonStrikerId: '', bowlerId: '',
  runs: 0, extraType: null, extraValue: 1,
  isWicket: false, wicketType: '', fielder: '', dismissedPlayerId: '',
  shotType: '', shotZone: '', footwork: '', timing: '',
  deliveryType: '', line: '', length: '', speed: '',
  commentary: '',
};

export default function BallEntry({ battingPlayers, bowlingPlayers, defaultStriker, defaultNonStriker, defaultBowler, onSubmit }) {
  const [form, setForm] = useState({
    ...initialForm,
    batsmanId: defaultStriker || '',
    nonStrikerId: defaultNonStriker || '',
    bowlerId: defaultBowler || '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // The parent always computes an authoritative value here (per cricket's
    // strike-rotation rules) — including an intentional '' when a new
    // batsman or bowler must be picked (post-wicket, post-over). So this
    // assigns directly rather than falling back to the old local value.
    setForm((f) => ({
      ...f,
      batsmanId: defaultStriker ?? f.batsmanId,
      nonStrikerId: defaultNonStriker ?? f.nonStrikerId,
      bowlerId: defaultBowler ?? f.bowlerId,
    }));
  }, [defaultStriker, defaultNonStriker, defaultBowler]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const reset = (keepPlayers = true) =>
    setForm((f) => ({
      ...initialForm,
      batsmanId: keepPlayers ? f.batsmanId : '',
      nonStrikerId: keepPlayers ? f.nonStrikerId : '',
      bowlerId: keepPlayers ? f.bowlerId : '',
    }));

  const submit = async () => {
    if (!form.batsmanId || !form.bowlerId) return toast.error('Select batsman and bowler');
    if (form.isWicket && !form.wicketType) return toast.error('Select dismissal type');
    setSubmitting(true);
    try {
      await onSubmit({
        batsmanId: form.batsmanId,
        bowlerId: form.bowlerId,
        nonStrikerId: form.nonStrikerId || null,
        runs: Number(form.runs),
        extras: form.extraType ? { type: form.extraType, value: Number(form.extraValue) } : { type: null, value: 0 },
        isWicket: form.isWicket,
        wicketType: form.isWicket ? form.wicketType : null,
        fielder: form.isWicket ? form.fielder || null : null,
        dismissedPlayerId: form.isWicket ? form.dismissedPlayerId || form.batsmanId : null,
        shotType: form.shotType || null,
        shotZone: form.shotZone || null,
        footwork: form.footwork || null,
        timing: form.timing || null,
        deliveryType: form.deliveryType || null,
        line: form.line || null,
        length: form.length || null,
        speed: form.speed ? Number(form.speed) : null,
        commentary: form.commentary,
      });
      reset(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit ball');
    } finally {
      setSubmitting(false);
    }
  };

  useKeyboardShortcuts(
    {
      onRun: (n) => set({ runs: n, extraType: null }),
      onWicketToggle: () => set({ isWicket: !form.isWicket }),
      onExtrasToggle: () => set({ extraType: form.extraType ? null : 'wide' }),
      onSubmit: submit,
    },
    true
  );

  return (
    <div className="card p-4 space-y-5">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-sm">Ball Entry</p>
        <p className="text-[10px] text-text-muted font-mono">0-6 runs · W wicket · E extras · ⏎ submit</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Batsman (striker)</label>
          <select className="input" value={form.batsmanId} onChange={(e) => set({ batsmanId: e.target.value })}>
            <option value="">Select…</option>
            {battingPlayers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Non-striker</label>
          <select className="input" value={form.nonStrikerId} onChange={(e) => set({ nonStrikerId: e.target.value })}>
            <option value="">Select…</option>
            {battingPlayers.filter((p) => p._id !== form.batsmanId).map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Bowler</label>
        <select className="input" value={form.bowlerId} onChange={(e) => set({ bowlerId: e.target.value })}>
          <option value="">Select…</option>
          {bowlingPlayers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
        </select>
      </div>

      <div>
        <label className="label">Runs off bat</label>
        <div className="grid grid-cols-6 gap-2">
          {[0, 1, 2, 3, 4, 6].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => set({ runs: r, extraType: form.extraType === 'wide' ? null : form.extraType })}
              className={`py-3 rounded-lg font-display text-2xl border transition-all ${
                form.runs === r && !form.extraType ? 'bg-accent text-bg border-accent shadow-glow' : 'border-border text-text-primary hover:border-accent/50'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="label mb-0">Extras</label>
          {form.extraType && (
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => set({ extraValue: Math.max(1, form.extraValue - 1) })} className="w-5 h-5 rounded bg-surface2 border border-border text-xs">−</button>
              <span className="text-xs font-mono w-4 text-center">{form.extraValue}</span>
              <button type="button" onClick={() => set({ extraValue: form.extraValue + 1 })} className="w-5 h-5 rounded bg-surface2 border border-border text-xs">+</button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {EXTRAS.map((ex) => (
            <Chip key={ex} color="amber" active={form.extraType === ex} onClick={() => set({ extraType: form.extraType === ex ? null : ex })}>
              {ex === 'legbye' ? 'Leg Bye' : ex === 'noball' ? 'No Ball' : ex}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="label mb-0">Wicket</label>
          <button
            type="button"
            onClick={() => set({ isWicket: !form.isWicket })}
            className={`px-4 py-1 rounded-full text-xs font-bold border transition-colors ${
              form.isWicket ? 'bg-danger text-white border-danger' : 'border-border text-text-muted'
            }`}
          >
            {form.isWicket ? 'WICKET ON' : 'OFF'}
          </button>
        </div>
        {form.isWicket && (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-2">
              {WICKET_TYPES.map((w) => (
                <Chip key={w} color="danger" active={form.wicketType === w} onClick={() => set({ wicketType: w })}>{w}</Chip>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Fielder (if applicable)</label>
                <select className="input" value={form.fielder} onChange={(e) => set({ fielder: e.target.value })}>
                  <option value="">—</option>
                  {bowlingPlayers.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Batsman out</label>
                <select className="input" value={form.dismissedPlayerId} onChange={(e) => set({ dismissedPlayerId: e.target.value })}>
                  <option value={form.batsmanId}>Striker</option>
                  {form.nonStrikerId && <option value={form.nonStrikerId}>Non-striker</option>}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-border">
        <p className="text-xs font-bold text-accent uppercase tracking-widest mb-3">Batting Analysis</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Shot Type</label>
            <div className="flex flex-wrap gap-1.5">
              {SHOT_TYPES.map((s) => (
                <Chip key={s} active={form.shotType === s} onClick={() => set({ shotType: form.shotType === s ? '' : s })}>{s}</Chip>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div>
                <label className="label">Footwork</label>
                <div className="flex flex-col gap-1.5">
                  {FOOTWORK.map((f) => (
                    <Chip key={f} active={form.footwork === f} onClick={() => set({ footwork: form.footwork === f ? '' : f })}>{f}</Chip>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Timing</label>
                <div className="flex flex-col gap-1.5">
                  {TIMING.map((t) => (
                    <Chip key={t} active={form.timing === t} onClick={() => set({ timing: form.timing === t ? '' : t })}>{t}</Chip>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div>
            <label className="label">Shot Zone (click the wagon wheel)</label>
            <WagonWheel size={230} interactive selectedZone={form.shotZone} onSelectZone={(z) => set({ shotZone: z })} />
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-border">
        <p className="text-xs font-bold text-accent-alt uppercase tracking-widest mb-3">Bowling Analysis</p>
        <div className="space-y-3">
          <div>
            <label className="label">Delivery Type</label>
            <div className="flex flex-wrap gap-1.5">
              {DELIVERY_TYPES.map((d) => (
                <Chip key={d} color="amber" active={form.deliveryType === d} onClick={() => set({ deliveryType: form.deliveryType === d ? '' : d })}>{d}</Chip>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Line</label>
              <div className="flex flex-wrap gap-1.5">
                {LINES.map((l) => (
                  <Chip key={l} color="amber" active={form.line === l} onClick={() => set({ line: form.line === l ? '' : l })}>{l}</Chip>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Length</label>
              <div className="flex flex-wrap gap-1.5">
                {LENGTHS.map((l) => (
                  <Chip key={l} color="amber" active={form.length === l} onClick={() => set({ length: form.length === l ? '' : l })}>{l}</Chip>
                ))}
              </div>
            </div>
          </div>
          <div className="w-32">
            <label className="label">Speed (km/h)</label>
            <input className="input font-mono" type="number" min="0" max="200" value={form.speed} onChange={(e) => set({ speed: e.target.value })} />
          </div>
        </div>
      </div>

      <div>
        <label className="label">Commentary (optional)</label>
        <textarea
          className="input resize-none"
          rows={2}
          value={form.commentary}
          onChange={(e) => set({ commentary: e.target.value })}
          placeholder="Short note for the ball log…"
        />
      </div>

      <button onClick={submit} disabled={submitting} className="btn-primary w-full py-3 text-base disabled:opacity-50">
        {submitting ? 'Submitting…' : 'SUBMIT BALL'}
      </button>
    </div>
  );
}
