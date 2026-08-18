import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import ShotPieChart, { EmptyState } from '../../components/Charts/ShotPieChart';
import LengthHeatmap from '../../components/Charts/LengthHeatmap';
import PitchMap from '../../components/PitchMap';
import { exportNodeToPdf } from '../../lib/exportPdf';

export default function BowlingReport() {
  const { matchId, playerId } = useParams();
  const [report, setReport] = useState(null);
  const [exporting, setExporting] = useState(false);
  const pageRef = useRef(null);

  useEffect(() => {
    api.get(`/api/reports/player/${playerId}/bowling`, { params: { matchId } }).then(({ data }) => setReport(data));
  }, [playerId, matchId]);

  const download = async () => {
    setExporting(true);
    try {
      await exportNodeToPdf(pageRef.current, `${report.player.name.replace(/\s+/g, '_')}_bowling_report.pdf`);
    } catch (err) {
      toast.error('Failed to export PDF');
    } finally {
      setExporting(false);
    }
  };

  if (!report) return <div className="p-8 text-text-muted text-sm">Loading…</div>;
  const { player, figures, wicketMap, deliveryDistribution, lineLengthHeatmap, overEconomy, matchups, deliveries } = report;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <Link to={`/reports/match/${matchId}`} className="text-xs text-text-muted hover:text-accent">← Match summary</Link>
        <button onClick={download} disabled={exporting} className="btn-secondary text-xs px-4 py-2 disabled:opacity-50">
          {exporting ? 'Exporting…' : 'Export PDF'}
        </button>
      </div>

      <div ref={pageRef} className="bg-bg p-2">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-16 h-16 rounded-full bg-surface2 border border-border overflow-hidden flex items-center justify-center shrink-0">
            {player.photoUrl ? <img src={player.photoUrl} className="w-full h-full object-cover" /> : <span className="font-display text-3xl text-text-muted">{player.name[0]}</span>}
          </div>
          <div>
            <p className="text-accent-alt text-xs uppercase tracking-[0.3em] mb-1">Bowling Report</p>
            <h1 className="font-display text-4xl tracking-wide">{player.name.toUpperCase()}</h1>
            <p className="text-text-muted text-sm">#{player.jerseyNumber} · {player.role}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-8">
          {[
            ['Overs', figures.overs],
            ['Maidens', figures.maidens],
            ['Runs', figures.runs],
            ['Wickets', figures.wickets],
            ['Economy', figures.economy],
            ['Average', figures.average ?? '—'],
          ].map(([label, value]) => (
            <div key={label} className="card p-4 text-center">
              <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">{label}</p>
              <p className="font-display text-2xl">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div className="card p-5">
            <p className="label mb-3">Wicket Map — Shot Types Conceded</p>
            <ShotPieChart data={wicketMap} dataKey="count" nameKey="type" />
          </div>
          <div className="card p-5">
            <p className="label mb-3">Delivery Type Distribution</p>
            <ShotPieChart data={deliveryDistribution} dataKey="count" nameKey="type" />
          </div>
        </div>

        <div className="card p-5 mb-4">
          <p className="label mb-3">Over-by-over Economy</p>
          {overEconomy.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={overEconomy} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#1F2937" vertical={false} />
                <XAxis dataKey="over" tick={{ fill: '#64748B', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1F2937', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="economy" stroke="#F59E0B" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <EmptyState />}
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div className="card p-5">
            <p className="label mb-3">Bowling Pitch Map</p>
            <PitchMap deliveries={deliveries} width={240} height={300} />
          </div>
          <div className="card p-5">
            <p className="label mb-3">Line &amp; Length Heatmap (runs conceded)</p>
            <LengthHeatmap grid={lineLengthHeatmap} />
          </div>
        </div>

        <div className="card p-5">
          <p className="label mb-3">Batsman Matchups</p>
          <div className="space-y-2">
            {matchups.map((m) => (
              <div key={m.batsmanId} className="flex items-center justify-between text-sm py-1.5 border-b border-border last:border-0">
                <span>{m.name}</span>
                <span className="font-mono text-text-muted">{m.runs} runs · {m.balls} balls{m.dismissals ? ` · ${m.dismissals} dismissal(s)` : ''}</span>
              </div>
            ))}
            {matchups.length === 0 && <p className="text-xs text-text-muted">No matchup data yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
