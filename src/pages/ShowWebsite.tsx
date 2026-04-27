import { useEffect, useState } from 'react';
import {
  Globe, Play, Rss, Share2, ExternalLink, ChevronDown,
  Mic, Users, Star, Twitter, Linkedin, Copy, Check, Monitor, Smartphone
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Show, Episode } from '../types';

function formatDuration(s: number) {
  if (!s) return '';
  const m = Math.floor(s / 60);
  return `${m} min`;
}

export default function ShowWebsite() {
  const { user } = useAuth();
  const [shows, setShows] = useState<Show[]>([]);
  const [selectedShow, setSelectedShow] = useState<Show | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    if (!user) return;
    supabase.from('shows').select('*').eq('owner_id', user.id).then(({ data }) => {
      setShows(data ?? []);
      if (data && data.length > 0) setSelectedShow(data[0]);
      setLoading(false);
    });
  }, [user]);

  useEffect(() => {
    if (!selectedShow) return;
    supabase.from('episodes').select('*').eq('show_id', selectedShow.id).eq('status', 'published')
      .order('published_at', { ascending: false }).limit(10)
      .then(({ data }) => setEpisodes(data ?? []));
  }, [selectedShow]);

  function copyRssUrl() {
    navigator.clipboard.writeText(selectedShow?.rss_url ?? `https://wcs.fm/feed/${selectedShow?.id?.slice(0, 8)}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"
          style={{ boxShadow: '0 0 16px rgba(0,212,255,0.3)' }} />
      </div>
    );
  }

  if (shows.length === 0) {
    return (
      <div className="p-8 max-w-2xl mx-auto text-center">
        <div className="glass-card p-12">
          <Globe className="w-12 h-12 text-chrome-muted mx-auto mb-4" />
          <h2 className="text-xl font-bold text-chrome-100 mb-2">No shows yet</h2>
          <p className="text-chrome-muted text-sm">Create a show first to preview its public website.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      {/* Settings panel */}
      <div className="w-72 flex-shrink-0 hidden lg:flex flex-col overflow-y-auto"
        style={{ background: 'rgba(9,11,16,0.8)', borderRight: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="p-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Public Site</div>
          <h2 className="font-bold text-chrome-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-cyan-500" />
            Show Website
          </h2>
          <p className="text-chrome-muted text-xs mt-1">Configure and preview your public podcast page.</p>
        </div>

        <div className="p-5 space-y-5 flex-1">
          <div>
            <label className="label">Show</label>
            <div className="relative">
              <select className="input appearance-none pr-8" value={selectedShow?.id ?? ''}
                onChange={e => { const s = shows.find(sh => sh.id === e.target.value); if (s) setSelectedShow(s); }}>
                {shows.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-chrome-muted pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="label">Preview Mode</label>
            <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
              {([['desktop', Monitor], ['mobile', Smartphone]] as const).map(([m, Icon]) => (
                <button key={m}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-smooth capitalize"
                  style={{
                    background: previewMode === m ? 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' : 'rgba(255,255,255,0.03)',
                    color: previewMode === m ? '#0a0b0f' : '#8899b0',
                  }}
                  onClick={() => setPreviewMode(m)}>
                  <Icon className="w-3.5 h-3.5" /> {m}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Distribution</label>
            <div className="space-y-2">
              {[{ name: 'Spotify', color: '#10b981' }, { name: 'Apple Podcasts', color: '#00d4ff' }, { name: 'Google Podcasts', color: '#f59e0b' }].map(p => (
                <div key={p.name} className="flex items-center gap-3 p-3 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ background: p.color, boxShadow: `0 0 6px ${p.color}` }} />
                  <span className="text-sm text-chrome-200 flex-1">{p.name}</span>
                  <button className="text-xs text-cyan-500 hover:text-cyan-300 transition-smooth font-medium">Connect</button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="label">RSS Feed</label>
            <div className="flex gap-2">
              <input className="input flex-1 text-xs" readOnly
                value={selectedShow?.rss_url ?? `https://wcs.fm/feed/${selectedShow?.id?.slice(0, 8)}`} />
              <button className="btn-secondary px-3" onClick={copyRssUrl}>
                {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="label">Share</label>
            <div className="flex gap-2">
              <button className="btn-secondary flex-1 flex items-center justify-center gap-1.5 text-xs py-2">
                <Twitter className="w-3.5 h-3.5" /> Twitter
              </button>
              <button className="btn-secondary flex-1 flex items-center justify-center gap-1.5 text-xs py-2">
                <Linkedin className="w-3.5 h-3.5" /> LinkedIn
              </button>
            </div>
          </div>
        </div>

        <div className="p-5" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <button className="btn-primary w-full flex items-center justify-center gap-2 text-sm">
            <ExternalLink className="w-4 h-4" /> View Live Site
          </button>
        </div>
      </div>

      {/* Preview */}
      <div className="flex-1 overflow-y-auto p-6 flex items-start justify-center"
        style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(0,212,255,0.04) 0%, transparent 60%)' }}>
        <div className={`overflow-hidden transition-all duration-300 ${previewMode === 'mobile' ? 'w-[375px]' : 'w-full max-w-4xl'}`}
          style={{
            background: '#07090d',
            border: '1px solid rgba(255,255,255,0.1)',
            boxShadow: '0 0 0 1px rgba(0,212,255,0.06), 0 20px 60px rgba(0,0,0,0.8)',
            borderRadius: previewMode === 'mobile' ? '40px' : '16px',
            padding: previewMode === 'mobile' ? '0' : '0',
          }}>

          {selectedShow && (
            <>
              {/* Hero */}
              <div className="relative h-72 overflow-hidden flex items-end"
                style={{
                  background: selectedShow.artwork_url
                    ? `linear-gradient(to bottom, rgba(7,9,13,0.3), rgba(7,9,13,0.95)), url(${selectedShow.artwork_url}) center/cover`
                    : 'linear-gradient(135deg, #0a1525 0%, #060d1a 100%)',
                  borderRadius: previewMode === 'mobile' ? '40px 40px 0 0' : '16px 16px 0 0',
                }}>

                {/* Grid pattern */}
                <div className="absolute inset-0 opacity-[0.04]"
                  style={{ backgroundImage: 'linear-gradient(rgba(0,212,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,1) 1px, transparent 1px)', backgroundSize: '30px 30px' }} />

                {/* Glow */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-32 pointer-events-none opacity-20"
                  style={{ background: 'radial-gradient(ellipse, #00d4ff 0%, transparent 70%)' }} />

                <div className="absolute top-0 left-0 right-0 h-px"
                  style={{ background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.5), transparent)' }} />

                <div className="relative p-7 flex items-end gap-5 w-full">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0 flex items-center justify-center"
                    style={{ border: '1px solid rgba(0,212,255,0.25)', boxShadow: '0 0 20px rgba(0,212,255,0.2)' }}>
                    {selectedShow.artwork_url
                      ? <img src={selectedShow.artwork_url} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center" style={{ background: 'rgba(0,212,255,0.08)' }}>
                          <Mic className="w-9 h-9 text-cyan-500" />
                        </div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="badge text-[10px] mb-2"
                      style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)', color: '#00d4ff' }}>
                      {selectedShow.category}
                    </span>
                    <h1 className="text-2xl font-bold text-white leading-tight">{selectedShow.title}</h1>
                    {selectedShow.subtitle && <p className="text-chrome-muted text-sm mt-1 truncate">{selectedShow.subtitle}</p>}
                    <div className="flex items-center gap-3 mt-4">
                      <button className="flex items-center gap-2 text-sm font-bold px-5 py-2.5 rounded-xl text-graphite-200"
                        style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)', boxShadow: '0 0 20px rgba(0,212,255,0.4)' }}>
                        <Play className="w-4 h-4" fill="currentColor" /> Listen Now
                      </button>
                      <button className="flex items-center gap-2 text-sm font-medium px-4 py-2.5 rounded-xl text-chrome-200"
                        style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)' }}>
                        <Rss className="w-3.5 h-3.5" /> Subscribe
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Stats bar */}
              <div className="flex items-center gap-5 px-7 py-4 text-sm text-chrome-muted"
                style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span className="flex items-center gap-1.5"><Mic className="w-3.5 h-3.5 text-cyan-500" />{selectedShow.episode_count} episodes</span>
                <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-chrome-muted" />{selectedShow.total_downloads.toLocaleString()} downloads</span>
                <span className="ml-auto flex items-center gap-1.5 cursor-pointer hover:text-cyan-500 transition-smooth">
                  <Share2 className="w-3.5 h-3.5" /> Share
                </span>
              </div>

              {/* About */}
              {selectedShow.summary && (
                <div className="px-7 py-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <h2 className="font-bold text-chrome-100 mb-2">About this show</h2>
                  <p className="text-chrome-muted text-sm leading-relaxed">{selectedShow.summary}</p>
                </div>
              )}

              {/* Episodes */}
              <div className="px-7 py-6">
                <h2 className="font-bold text-chrome-100 mb-5">Latest Episodes</h2>
                {episodes.length === 0 ? (
                  <div className="text-center py-10 text-chrome-muted">
                    <Mic className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No published episodes yet.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {episodes.map((ep, i) => (
                      <div key={ep.id}
                        className="flex items-start gap-4 p-4 rounded-xl cursor-pointer group transition-all duration-150"
                        style={{
                          background: i === 0 ? 'rgba(0,212,255,0.05)' : 'rgba(255,255,255,0.02)',
                          border: `1px solid ${i === 0 ? 'rgba(0,212,255,0.2)' : 'rgba(255,255,255,0.05)'}`,
                        }}
                        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(0,212,255,0.2)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = i === 0 ? 'rgba(0,212,255,0.2)' : 'rgba(255,255,255,0.05)'; }}>
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{
                            background: i === 0 ? 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' : 'rgba(255,255,255,0.05)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            boxShadow: i === 0 ? '0 0 14px rgba(0,212,255,0.3)' : 'none',
                          }}>
                          {i === 0
                            ? <Play className="w-5 h-5 text-graphite-200" fill="currentColor" />
                            : <span className="text-chrome-500 font-bold text-sm">{i + 1}</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-chrome-100 text-sm leading-tight">{ep.title}</div>
                          {ep.summary && <p className="text-chrome-muted text-xs mt-1 line-clamp-2">{ep.summary}</p>}
                          <div className="flex items-center gap-3 mt-2 text-xs text-chrome-500">
                            {ep.published_at && <span>{new Date(ep.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>}
                            {ep.duration_seconds > 0 && <span>{formatDuration(ep.duration_seconds)}</span>}
                          </div>
                        </div>
                        <button
                          className="opacity-0 group-hover:opacity-100 transition-smooth w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                          style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)', boxShadow: '0 0 12px rgba(0,212,255,0.4)' }}>
                          <Play className="w-4 h-4 text-graphite-200" fill="currentColor" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Platform badges */}
              <div className="px-7 py-6" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.2)' }}>
                <p className="text-center text-xs text-chrome-500 mb-4 tracking-widest uppercase">Available On</p>
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  {['Spotify', 'Apple Podcasts', 'Google Podcasts', 'Amazon Music'].map(p => (
                    <span key={p} className="px-3 py-1.5 rounded-lg text-xs font-medium text-chrome-muted"
                      style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="px-7 py-5 flex items-center justify-between"
                style={{ borderTop: '1px solid rgba(255,255,255,0.06)', borderRadius: previewMode === 'mobile' ? '0 0 40px 40px' : '0 0 16px 16px' }}>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' }}>
                    <Mic className="w-3 h-3 text-graphite-200" />
                  </div>
                  <span className="text-xs font-semibold text-chrome-muted">World Class Scholars</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-chrome-500">
                  <button className="flex items-center gap-1 hover:text-cyan-500 transition-smooth"><Star className="w-3 h-3" /> Review</button>
                  <button className="flex items-center gap-1 hover:text-cyan-500 transition-smooth"><Share2 className="w-3 h-3" /> Share</button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
