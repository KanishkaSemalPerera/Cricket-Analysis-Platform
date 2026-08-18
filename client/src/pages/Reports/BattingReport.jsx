import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import WagonWheel from '../../components/WagonWheel';
import ShotPieChart from '../../components/Charts/ShotPieChart';
import RunTimeline from '../../components/Charts/RunTimeline';
import LengthHeatmap from '../../components/Charts/LengthHeatmap';
import ScoringZonesRadar from '../../components/Charts/RadarChart';
import { exportNodeToPdf } from '../../lib/exportPdf';

export default function BattingReport() {
  const { matchId, playerId } = useParams();
  const [report, setReport] = useState(null);
  const [exporting, setExporting] = useState(false);
  const pageRef = useRef(null);

  useEffect(() => {
    api.get(`/api/reports/player/${playerId}/batting`, { params: { matchId } }).then(({ data }) => setReport(data));
  }, [playerId, matchId]);

  const download = async () => {
    setExporting(true);
    try {
      await exportNodeToPdf(pageRef.current, `${report.player.name.replace(/\s+/g, '_')}_batting_report.pdf`);
    } catch (err) {
      toast.error('Failed to export PDF');
    } finally {
      setExporting(false);
    }
  };

  if (!report) return <div className="p-8 text-text-muted text-sm">Loading…</div>;
  const { player, scorecard, shotMap, shotTypeBreakdown, timeline, footwork, timing, vsDeliveryType, lineLengthHeatmap } = report;

  const footworkData = Object.entries(footwork).filter(([, v]) => v > 0).map(([k, v]) => ({ type: k, count: v }));
  const timingData = Object.entries(timing).filter(([, v]) => v > 0).map(([k, v]) => ({ type: k, count: v }));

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
            <p className="text-accent text-xs uppercase tracking-[0.3em] mb-1">Batting Report</p>
            <h1 className="font-display text-4xl tracking-wide">{player.name.toUpperCase()}</h1>
            <p className="text-text-muted text-sm">#{player.jerseyNumber} · {player.role}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-8">
          {[
            ['Runs', scorecard.runs],
            ['Balls', scorecard.balls],
            ['4s', scorecard.fours],
            ['6s', scorecard.sixes],
            ['SR', scorecard.strikeRate],
            ['Dismissal', scorecard.dismissal || 'not out'],
          ].map(([label, value]) => (
            <div key={label} className="card p-4 text-center">
              <p className="text-[10px] text-text-muted uppercase tracking-wider mb-1">{label}</p>
              <p className="font-display text-2xl">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div className="card p-5">
            <p className="label mb-3">Shot Map (Wagon Wheel)</p>
            <WagonWheel size={280} shots={shotMap.filter((s) => s.runs > 0).map((s) => ({ zone: s.zone, runs: Math.min(s.runs, 6) }))} />
          </div>
          <div className="card p-5">
            <p className="label mb-3">Shot Type Breakdown</p>
            <ShotPieChart data={shotTypeBreakdown} dataKey="count" nameKey="type" />
          </div>
        </div>

        <div className="card p-5 mb-4">
          <p className="label mb-3">Ball-by-ball Run Timeline</p>
          <RunTimeline data={timeline} />
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div className="card p-5">
            <p className="label mb-3">Footwork</p>
            <ShotPieChart data={footworkData} dataKey="count" nameKey="type" />
          </div>
          <div className="card p-5">
            <p className="label mb-3">Timing</p>
            <ShotPieChart data={timingData} dataKey="count" nameKey="type" />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4 mb-4">
          <div className="card p-5">
            <p className="label mb-3">vs Delivery Type</p>
            <ScoringZonesRadar data={vsDeliveryType.map((d) => ({ zone: d.type, runs: d.runs }))} />
          </div>
          <div className="card p-5">
            <p className="label mb-3">Scoring Zones</p>
            <ScoringZonesRadar data={shotMap} />
          </div>
        </div>

        <div className="card p-5">
          <p className="label mb-3">Line &amp; Length Heatmap</p>
          <LengthHeatmap grid={lineLengthHeatmap} />
        </div>
      </div>
    </div>
  );
}
