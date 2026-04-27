import { useEffect, useState } from 'react';
import { BarChart2, TrendingUp, Users, Play, Clock, Download, ChevronDown, Globe, ArrowUpRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Show } from '../types';

interface PeriodStat { date: string; downloads: number; listeners: number; }

function generateMockData(days: number): PeriodStat[] {
  const data: PeriodStat[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const base = Math.floor(Math.random() * 400) + 100;
    data.push({ date: d.toISOString().slice(0, 10), downloads: base + Math.floor(Math.random() * 200), listeners: Math.floor(base * 0.7) });
  }
  return data;
}

export default function Analytics() {
  const { user } = useAuth();
  const [shows, setShows] = useState<Show[]>([]);
  const [selectedShow, setSelectedShow] = useState<string>('all');
  const [period, setPeriod] = useState<'7d' | '30d' | '90d'>('30d');
  const [chartData, setChartData] = useState<PeriodStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase.from('shows').select('*').eq('owner_id', user.id).then(({ data }) => {
      setShows(data ?? []); setLoading(false);
    });
  }, [user]);

  useEffect(() => {
    const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
    setChartData(generateMockData(days));
  }, [period, selectedShow]);

  const totals = chartData.reduce((acc, d) => ({ downloads: acc.downloads + d.downloads, listeners: acc.listeners + d.listeners }), { downloads: 0, listeners: 0 });
  const maxVal = Math.max(...chartData.map(d => d.downloads), 1);

  const platforms = [
    { name: 'Spotify', pct: 38, color: '#10b981' },
    { name: 'Apple Podcasts', pct: 27, color: '#00d4ff' },
    { name: 'Google Podcasts', pct: 14, color: '#f59e0b' },
    { name: 'Web Player', pct: 12, color: '#a855f7' },
    { name: 'Other', pct: 9, color: 'rgba(200,214,229,0.3)' },
  ];

  const topEpisodes = [
    { title: 'The Future of AI in Education', downloads: 4821, change: '+12%', up: true },
    { title: 'Neuroscience for Caregivers', downloads: 3976, change: '+8%', up: true },
    { title: 'Global Classroom AI', downloads: 3201, change: '+22%', up: true },
    { title: 'Research Methods in 2024', downloads: 2890, change: '-3%', up: false },
    { title: 'Learning Science Deep Dive', downloads: 2541, change: '+5%', up: true },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"
          style={{ boxShadow: '0 0 16px rgba(0,212,255,0.3)' }} />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Performance</div>
          <h1 className="text-2xl font-bold text-chrome-100">Analytics</h1>
          <p className="text-chrome-muted text-sm mt-1">Track performance across all your shows and episodes.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {shows.length > 0 && (
            <div className="relative">
              <select className="input pr-8 appearance-none text-sm" value={selectedShow} onChange={e => setSelectedShow(e.target.value)}>
                <option value="all">All Shows</option>
                {shows.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-chrome-muted pointer-events-none" />
            </div>
          )}
          <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
            {(['7d', '30d', '90d'] as const).map(p => (
              <button key={p}
                className="px-4 py-2 text-sm font-medium transition-smooth"
                style={{
                  background: period === p ? 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' : 'rgba(255,255,255,0.03)',
                  color: period === p ? '#0a0b0f' : '#8899b0',
                  boxShadow: period === p ? '0 0 12px rgba(0,212,255,0.25)' : 'none',
                }}
                onClick={() => setPeriod(p)}>{p}</button>
            ))}
          </div>
          <button className="btn-secondary flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Downloads', value: totals.downloads.toLocaleString(), icon: TrendingUp, color: '#00d4ff', glow: 'rgba(0,212,255,0.15)', change: '+14%' },
          { label: 'Unique Listeners', value: Math.round(totals.listeners).toLocaleString(), icon: Users, color: '#a855f7', glow: 'rgba(168,85,247,0.15)', change: '+9%' },
          { label: 'Total Plays', value: Math.round(totals.listeners * 1.2).toLocaleString(), icon: Play, color: '#f59e0b', glow: 'rgba(245,158,11,0.15)', change: '+18%' },
          { label: 'Avg. Listen Time', value: '24m 17s', icon: Clock, color: '#10b981', glow: 'rgba(16,185,129,0.15)', change: '+2m' },
        ].map(({ label, value, icon: Icon, color, glow, change }) => (
          <div key={label} className="stat-card">
            <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full pointer-events-none opacity-30"
              style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)` }} />
            <div className="flex items-start justify-between">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: glow, border: `1px solid ${color}30` }}>
                <Icon className="w-4 h-4" style={{ color }} />
              </div>
              <span className="text-xs font-semibold text-success flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" />{change}
              </span>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-chrome-100">{value}</div>
              <div className="text-xs text-chrome-muted mt-0.5">{label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-semibold text-chrome-100 flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-cyan-500" />
            Downloads Over Time
          </h2>
          <div className="flex items-center gap-4 text-xs text-chrome-muted">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ background: '#00d4ff' }} />Downloads</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ background: 'rgba(168,85,247,0.5)' }} />Listeners</span>
          </div>
        </div>

        {/* Bars */}
        <div className="flex items-end gap-1 h-52 overflow-hidden">
          {chartData.map((d, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-0.5 cursor-pointer group min-w-0 relative">
              <div className="absolute bottom-0 w-full flex flex-col gap-0.5">
                {/* Listener bar */}
                <div className="w-full rounded-sm transition-all duration-300"
                  style={{ height: `${(d.listeners / maxVal) * 100}px`, background: 'rgba(168,85,247,0.3)' }} />
                {/* Download bar */}
                <div className="w-full rounded-t-sm transition-all duration-300 group-hover:brightness-125"
                  style={{ height: `${(d.downloads / maxVal) * 180}px`, background: 'linear-gradient(to top, rgba(0,212,255,0.6), rgba(0,212,255,0.9))' }}>
                  {/* Tooltip */}
                  <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-1 rounded-lg text-xs font-semibold text-graphite-200 opacity-0 group-hover:opacity-100 transition-smooth pointer-events-none whitespace-nowrap"
                    style={{ background: '#00d4ff', boxShadow: '0 0 12px rgba(0,212,255,0.5)' }}>
                    {d.downloads}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* X axis labels */}
        {chartData.length <= 14 && (
          <div className="flex items-center gap-1 mt-2 overflow-hidden">
            {chartData.map((d, i) => (
              <div key={i} className="flex-1 text-center">
                <span className="text-[9px] text-chrome-500">{d.date.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Platform breakdown */}
        <div className="glass-card p-6">
          <h2 className="font-semibold text-chrome-100 mb-5">Platform Distribution</h2>
          <div className="space-y-4">
            {platforms.map(p => (
              <div key={p.name}>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-chrome-muted flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ background: p.color, boxShadow: `0 0 6px ${p.color}` }} />
                    {p.name}
                  </span>
                  <span className="font-semibold text-chrome-200">{p.pct}%</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${p.pct}%`, background: p.color, boxShadow: `0 0 8px ${p.color}40` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top episodes */}
        <div className="glass-card p-6">
          <h2 className="font-semibold text-chrome-100 mb-5">Top Episodes</h2>
          <div className="space-y-3">
            {topEpisodes.map((ep, i) => (
              <div key={ep.title} className="flex items-center gap-4 p-3 rounded-xl transition-smooth"
                style={{ background: i === 0 ? 'rgba(0,212,255,0.05)' : 'rgba(255,255,255,0.02)', border: `1px solid ${i === 0 ? 'rgba(0,212,255,0.15)' : 'transparent'}` }}>
                <span className="text-lg font-bold w-7 flex-shrink-0 text-center"
                  style={{ color: i === 0 ? '#00d4ff' : 'rgba(200,214,229,0.3)' }}>
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-chrome-200 truncate">{ep.title}</div>
                  <div className="text-xs text-chrome-muted">{ep.downloads.toLocaleString()} downloads</div>
                </div>
                <span className={`text-xs font-semibold ${ep.up ? 'text-success' : 'text-danger'}`}>{ep.change}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Geographic reach */}
      <div className="glass-card p-6">
        <h2 className="font-semibold text-chrome-100 mb-4 flex items-center gap-2">
          <Globe className="w-4 h-4 text-cyan-500" />
          Geographic Reach
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { country: 'United States', pct: 42, flag: '🇺🇸' },
            { country: 'United Kingdom', pct: 18, flag: '🇬🇧' },
            { country: 'Canada', pct: 11, flag: '🇨🇦' },
            { country: 'Australia', pct: 8, flag: '🇦🇺' },
            { country: 'Germany', pct: 6, flag: '🇩🇪' },
            { country: 'India', pct: 5, flag: '🇮🇳' },
            { country: 'Brazil', pct: 4, flag: '🇧🇷' },
            { country: 'Other', pct: 6, flag: '🌍' },
          ].map(g => (
            <div key={g.country} className="flex items-center gap-3 p-3 rounded-xl transition-smooth"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <span className="text-lg">{g.flag}</span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-chrome-200 truncate">{g.country}</div>
                <div className="text-xs text-chrome-muted">{g.pct}%</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
