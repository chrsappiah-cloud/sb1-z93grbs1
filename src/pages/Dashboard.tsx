import { useEffect, useState } from 'react';
import {
  TrendingUp, Mic, Play, Clock, Plus, ArrowUpRight,
  Calendar, Zap, ChevronRight, Radio, Activity, Headphones
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Show, Episode } from '../types';

interface DashStats {
  totalDownloads: number;
  totalShows: number;
  draftEpisodes: number;
  publishedEpisodes: number;
}

function formatNum(n: number) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function WaveformBars({ active = false }: { active?: boolean }) {
  const heights = [3, 5, 8, 6, 10, 7, 9, 5, 3, 7, 8, 5, 4];
  return (
    <div className="flex items-end gap-0.5 h-6">
      {heights.map((h, i) => (
        <div key={i} className="w-0.5 rounded-full"
          style={{
            height: `${h * 2}px`,
            background: active ? '#00d4ff' : 'rgba(200,214,229,0.2)',
            animation: active ? `waveform ${0.8 + i * 0.08}s ease-in-out infinite` : 'none',
            animationDelay: `${i * 0.06}s`,
          }} />
      ))}
    </div>
  );
}

interface DashboardProps {
  onNavigate: (page: 'shows' | 'episodes') => void;
}

export default function Dashboard({ onNavigate }: DashboardProps) {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState<DashStats>({ totalDownloads: 0, totalShows: 0, draftEpisodes: 0, publishedEpisodes: 0 });
  const [recentEpisodes, setRecentEpisodes] = useState<Episode[]>([]);
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    async function load() {
      const [showsRes, episodesRes] = await Promise.all([
        supabase.from('shows').select('*').eq('owner_id', user!.id).order('created_at', { ascending: false }),
        supabase.from('episodes').select('*, shows!inner(owner_id)').eq('shows.owner_id', user!.id).order('created_at', { ascending: false }).limit(20),
      ]);
      const showData: Show[] = showsRes.data ?? [];
      const epData: Episode[] = episodesRes.data ?? [];
      setShows(showData.slice(0, 4));
      setRecentEpisodes(epData.slice(0, 6));
      setStats({
        totalDownloads: showData.reduce((s, sh) => s + sh.total_downloads, 0),
        totalShows: showData.length,
        draftEpisodes: epData.filter(e => e.status === 'draft').length,
        publishedEpisodes: epData.filter(e => e.status === 'published').length,
      });
      setLoading(false);
    }
    load();
  }, [user]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const scheduledEps = recentEpisodes.filter(e => e.status === 'scheduled' && e.scheduled_publish_at);

  const statCards = [
    { label: 'Total Downloads', value: formatNum(stats.totalDownloads), icon: TrendingUp, color: '#00d4ff', glow: 'rgba(0,212,255,0.2)', change: '+14%' },
    { label: 'Active Shows', value: String(stats.totalShows), icon: Radio, color: '#a855f7', glow: 'rgba(168,85,247,0.2)', change: '' },
    { label: 'Draft Episodes', value: String(stats.draftEpisodes), icon: Mic, color: '#f59e0b', glow: 'rgba(245,158,11,0.2)', change: '' },
    { label: 'Published', value: String(stats.publishedEpisodes), icon: Play, color: '#10b981', glow: 'rgba(16,185,129,0.2)', change: '+3' },
  ];

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"
            style={{ boxShadow: '0 0 16px rgba(0,212,255,0.3)' }} />
          <p className="text-chrome-muted text-sm">Loading studio data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <WaveformBars active={stats.publishedEpisodes > 0} />
            <span className="text-xs font-semibold tracking-widest uppercase text-cyan-500">Control Room</span>
          </div>
          <h1 className="text-2xl font-bold text-chrome-100">
            {greeting}, <span className="text-gradient-cyan">{profile?.display_name?.split(' ')[0] ?? 'Creator'}</span>
          </h1>
          <p className="text-chrome-muted text-sm mt-1">Your studio is ready. Here's today's overview.</p>
        </div>
        <button className="btn-primary flex items-center gap-2 whitespace-nowrap text-sm"
          onClick={() => onNavigate('episodes')}>
          <Plus className="w-4 h-4" />
          New Episode
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, glow, change }) => (
          <div key={label} className="stat-card relative overflow-hidden cursor-default"
            style={{ transition: 'all 0.2s' }}>
            {/* Background glow */}
            <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full opacity-20 pointer-events-none"
              style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)` }} />
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: glow, border: `1px solid ${color}30` }}>
                <Icon className="w-4 h-4" style={{ color }} />
              </div>
              {change && (
                <span className="text-xs font-semibold text-success flex items-center gap-0.5">
                  <ArrowUpRight className="w-3 h-3" />{change}
                </span>
              )}
            </div>
            <div className="mt-3">
              <div className="text-3xl font-bold text-chrome-100 tracking-tight">{value}</div>
              <div className="text-xs text-chrome-muted mt-0.5">{label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Recent Episodes */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-500" />
              <h2 className="font-semibold text-chrome-100">Recent Episodes</h2>
            </div>
            <button className="text-xs text-cyan-500 font-semibold flex items-center gap-1 hover:text-cyan-300 transition-smooth"
              onClick={() => onNavigate('episodes')}>
              View all <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          {recentEpisodes.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
                style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.15)' }}>
                <Mic className="w-6 h-6 text-cyan-500" />
              </div>
              <p className="text-chrome-muted text-sm mb-4">No episodes yet.</p>
              <button className="btn-primary text-sm" onClick={() => onNavigate('episodes')}>
                Create your first episode
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {recentEpisodes.map(ep => {
                const statusColor = ep.status === 'published' ? '#10b981' : ep.status === 'scheduled' ? '#f59e0b' : 'rgba(200,214,229,0.3)';
                return (
                  <div key={ep.id}
                    className="flex items-center gap-4 p-3 rounded-xl cursor-pointer group transition-all duration-150"
                    style={{ border: '1px solid transparent' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(0,212,255,0.1)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; (e.currentTarget as HTMLDivElement).style.borderColor = 'transparent'; }}>
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.15)' }}>
                      <Mic className="w-4 h-4 text-cyan-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-chrome-200 text-sm truncate">{ep.title}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="w-1.5 h-1.5 rounded-full" style={{ background: statusColor }} />
                        <span className="text-xs text-chrome-muted capitalize">{ep.status}</span>
                        {ep.duration_seconds > 0 && (
                          <span className="text-xs text-chrome-500 flex items-center gap-0.5">
                            <Clock className="w-2.5 h-2.5" />
                            {formatDuration(ep.duration_seconds)}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-chrome-500 opacity-0 group-hover:opacity-100 transition-smooth" />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Publish queue */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-chrome-100 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gold-DEFAULT" />
                Scheduled
              </h2>
              {scheduledEps.length > 0 && (
                <span className="badge text-xs"
                  style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', color: '#f59e0b' }}>
                  {scheduledEps.length}
                </span>
              )}
            </div>
            {scheduledEps.length === 0 ? (
              <p className="text-chrome-muted text-sm text-center py-3">No scheduled episodes.</p>
            ) : (
              <div className="space-y-3">
                {scheduledEps.slice(0, 4).map(ep => (
                  <div key={ep.id} className="flex items-start gap-3 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-gold-DEFAULT mt-1.5 flex-shrink-0"
                      style={{ boxShadow: '0 0 6px rgba(245,158,11,0.6)' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-chrome-200 font-medium truncate text-xs">{ep.title}</div>
                      <div className="text-chrome-500 text-xs mt-0.5">
                        {ep.scheduled_publish_at
                          ? new Date(ep.scheduled_publish_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : 'Pending'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div className="glass-card p-5">
            <h2 className="font-semibold text-chrome-100 mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-violet-400" />
              Quick Actions
            </h2>
            <div className="space-y-1">
              {[
                { label: 'Create a new show', action: () => onNavigate('shows') },
                { label: 'Upload audio file', action: () => onNavigate('episodes') },
                { label: 'View analytics', action: () => onNavigate('episodes') },
              ].map(({ label, action }) => (
                <button key={label} onClick={action}
                  className="w-full flex items-center justify-between text-sm text-chrome-muted px-3 py-2.5 rounded-xl transition-all duration-150 group"
                  style={{ border: '1px solid transparent' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.07)'; (e.currentTarget as HTMLButtonElement).style.color = '#c8d6e5'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = ''; (e.currentTarget as HTMLButtonElement).style.borderColor = 'transparent'; (e.currentTarget as HTMLButtonElement).style.color = ''; }}>
                  {label}
                  <ChevronRight className="w-3.5 h-3.5 text-chrome-500" />
                </button>
              ))}
            </div>
          </div>

          {/* Shows */}
          {shows.length > 0 && (
            <div className="glass-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-chrome-100 flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-cyan-500" />
                  Your Shows
                </h2>
                <button className="text-xs text-cyan-500 font-semibold hover:text-cyan-300 transition-smooth"
                  onClick={() => onNavigate('shows')}>
                  Manage
                </button>
              </div>
              <div className="space-y-3">
                {shows.map(show => (
                  <div key={show.id} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0 flex items-center justify-center"
                      style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.15)' }}>
                      {show.artwork_url
                        ? <img src={show.artwork_url} alt="" className="w-9 h-9 object-cover" />
                        : <Radio className="w-4 h-4 text-cyan-500" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-chrome-200 truncate">{show.title}</div>
                      <div className="text-[10px] text-chrome-500">{show.episode_count} episodes</div>
                    </div>
                    <div className="w-1.5 h-1.5 rounded-full"
                      style={{
                        background: show.distribution_status === 'published' ? '#10b981' : show.distribution_status === 'connected' ? '#00d4ff' : 'rgba(200,214,229,0.3)',
                        boxShadow: show.distribution_status === 'published' ? '0 0 6px rgba(16,185,129,0.6)' : '',
                      }} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Empty state */}
      {shows.length === 0 && (
        <div className="glass-card p-10 text-center relative overflow-hidden">
          <div className="absolute inset-0 opacity-30 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(0,212,255,0.1) 0%, transparent 60%)' }} />
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)', boxShadow: '0 0 20px rgba(0,212,255,0.15)' }}>
              <Radio className="w-7 h-7 text-cyan-500" />
            </div>
            <h3 className="text-lg font-bold text-chrome-100 mb-2">Launch your first show</h3>
            <p className="text-chrome-muted text-sm max-w-sm mx-auto mb-6">
              Set up your podcast show to start uploading episodes, generating transcripts, and distributing globally.
            </p>
            <button className="btn-primary" onClick={() => onNavigate('shows')}>
              <Plus className="w-4 h-4 inline mr-2" />
              Create a Show
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
