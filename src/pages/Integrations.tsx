import { useEffect, useState } from 'react';
import { Radio, Music, Youtube, Twitter, Linkedin, Facebook, Instagram, Link2, CheckCircle, Plus, CreditCard as Edit3, Trash2, ExternalLink, RefreshCw, Globe, Rss, Zap, AlertCircle, Copy, Eye, EyeOff, ChevronRight, Podcast, Save, X, ShoppingBag } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

type Platform =
  | 'rss_com' | 'spotify' | 'apple_podcasts' | 'google_podcasts' | 'amazon_music'
  | 'youtube' | 'twitter_x' | 'linkedin' | 'facebook' | 'instagram'
  | 'tiktok' | 'threads' | 'bluesky' | 'mastodon' | 'newsletter' | 'codeadx';

interface Integration {
  id?: string;
  platform: Platform;
  display_name: string;
  handle: string;
  profile_url: string;
  feed_url: string;
  connected: boolean;
  auto_publish: boolean;
  notes: string;
  last_synced_at?: string | null;
}

interface PlatformMeta {
  label: string;
  icon: typeof Radio;
  color: string;
  bg: string;
  category: 'podcast' | 'social' | 'video' | 'newsletter';
  placeholder_handle: string;
  placeholder_url: string;
  help?: string;
  feed_field?: boolean;
  official_url?: string;
}

const platformMeta: Record<Platform, PlatformMeta> = {
  rss_com: {
    label: 'RSS.com', icon: Rss, color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',
    category: 'podcast', placeholder_handle: 'your-podcast-slug',
    placeholder_url: 'https://dashboard.rss.com/podcasts/your-podcast',
    help: 'Paste your RSS.com podcast dashboard URL to link your show',
    feed_field: true,
    official_url: 'https://dashboard.rss.com',
  },
  spotify: {
    label: 'Spotify', icon: Music, color: '#1db954', bg: 'rgba(29,185,84,0.08)',
    category: 'podcast', placeholder_handle: 'spotify:show:XXXXXXX',
    placeholder_url: 'https://open.spotify.com/show/your-show-id',
    help: 'Your Spotify for Podcasters show URL',
  },
  apple_podcasts: {
    label: 'Apple Podcasts', icon: Podcast, color: '#fc3c44', bg: 'rgba(252,60,68,0.08)',
    category: 'podcast', placeholder_handle: 'id000000000',
    placeholder_url: 'https://podcasts.apple.com/podcast/your-show/id000000000',
    help: 'Apple Podcasts show page URL for listener linking',
  },
  google_podcasts: {
    label: 'Google Podcasts', icon: Globe, color: '#4285f4', bg: 'rgba(66,133,244,0.08)',
    category: 'podcast', placeholder_handle: '',
    placeholder_url: 'https://podcasts.google.com/feed/your-feed',
    help: 'Google Podcasts feed URL',
  },
  amazon_music: {
    label: 'Amazon Music', icon: Music, color: '#00a8e1', bg: 'rgba(0,168,225,0.08)',
    category: 'podcast', placeholder_handle: '',
    placeholder_url: 'https://music.amazon.com/podcasts/your-show',
    help: 'Amazon Music / Audible podcast page URL',
  },
  youtube: {
    label: 'YouTube', icon: Youtube, color: '#ff0000', bg: 'rgba(255,0,0,0.08)',
    category: 'video', placeholder_handle: '@YourChannelHandle',
    placeholder_url: 'https://youtube.com/@YourChannelHandle',
    help: 'YouTube channel handle for video episode repurposing',
  },
  twitter_x: {
    label: 'X (Twitter)', icon: Twitter, color: '#e7e9ea', bg: 'rgba(231,233,234,0.06)',
    category: 'social', placeholder_handle: '@YourHandle',
    placeholder_url: 'https://x.com/YourHandle',
    help: 'Used to auto-generate episode announcement threads',
  },
  linkedin: {
    label: 'LinkedIn', icon: Linkedin, color: '#0a66c2', bg: 'rgba(10,102,194,0.08)',
    category: 'social', placeholder_handle: 'company/world-class-scholars',
    placeholder_url: 'https://linkedin.com/company/world-class-scholars',
    help: 'Company or personal page for professional episode sharing',
  },
  facebook: {
    label: 'Facebook', icon: Facebook, color: '#1877f2', bg: 'rgba(24,119,242,0.08)',
    category: 'social', placeholder_handle: 'WorldClassScholars',
    placeholder_url: 'https://facebook.com/WorldClassScholars',
    help: 'Page URL for auto-post generation',
  },
  instagram: {
    label: 'Instagram', icon: Instagram, color: '#e1306c', bg: 'rgba(225,48,108,0.08)',
    category: 'social', placeholder_handle: '@worldclassscholars',
    placeholder_url: 'https://instagram.com/worldclassscholars',
    help: 'Handle used for reel captions and story copy generation',
  },
  tiktok: {
    label: 'TikTok', icon: Zap, color: '#69c9d0', bg: 'rgba(105,201,208,0.08)',
    category: 'social', placeholder_handle: '@worldclassscholars',
    placeholder_url: 'https://tiktok.com/@worldclassscholars',
    help: 'TikTok handle for soundbite clip descriptions',
  },
  threads: {
    label: 'Threads', icon: Link2, color: '#e8e6e3', bg: 'rgba(232,230,227,0.06)',
    category: 'social', placeholder_handle: '@worldclassscholars',
    placeholder_url: 'https://threads.net/@worldclassscholars',
    help: 'Threads handle for long-form episode discussion posts',
  },
  bluesky: {
    label: 'Bluesky', icon: Globe, color: '#0085ff', bg: 'rgba(0,133,255,0.08)',
    category: 'social', placeholder_handle: 'worldclassscholars.bsky.social',
    placeholder_url: 'https://bsky.app/profile/worldclassscholars.bsky.social',
    help: 'Bluesky profile for decentralised audience reach',
  },
  mastodon: {
    label: 'Mastodon', icon: Globe, color: '#6364ff', bg: 'rgba(99,100,255,0.08)',
    category: 'social', placeholder_handle: '@wcs@mastodon.social',
    placeholder_url: 'https://mastodon.social/@wcs',
    help: 'Mastodon handle including the instance domain',
  },
  newsletter: {
    label: 'Newsletter / Email List', icon: CheckCircle, color: '#10b981', bg: 'rgba(16,185,129,0.08)',
    category: 'newsletter', placeholder_handle: '',
    placeholder_url: 'https://wcs.substack.com',
    help: 'Newsletter platform URL (Substack, ConvertKit, Mailchimp, etc.)',
  },
  codeadx: {
    label: 'CodeADX', icon: ShoppingBag, color: '#f59e0b', bg: 'rgba(245,158,11,0.08)',
    category: 'monetisation' as any,
    placeholder_handle: 'worldclassscholars',
    placeholder_url: 'https://app.codeadx.com/podcaster/deals',
    help: 'Promo code marketplace. Paste your CodeADX podcaster dashboard URL to link your deals account.',
    official_url: 'https://app.codeadx.com/podcaster/deals',
  },
};

const categoryOrder: Array<{ key: string; label: string; platforms: Platform[] }> = [
  {
    key: 'podcast',
    label: 'Podcast & Distribution',
    platforms: ['rss_com', 'spotify', 'apple_podcasts', 'google_podcasts', 'amazon_music'],
  },
  {
    key: 'social',
    label: 'Social Media',
    platforms: ['twitter_x', 'linkedin', 'facebook', 'instagram', 'tiktok', 'threads', 'bluesky', 'mastodon'],
  },
  {
    key: 'video',
    label: 'Video',
    platforms: ['youtube'],
  },
  {
    key: 'newsletter',
    label: 'Newsletter',
    platforms: ['newsletter'],
  },
  {
    key: 'monetisation',
    label: 'Monetisation',
    platforms: ['codeadx'],
  },
];

const defaultIntegration = (platform: Platform): Integration => ({
  platform,
  display_name: platformMeta[platform].label,
  handle: '',
  profile_url: '',
  feed_url: '',
  connected: false,
  auto_publish: false,
  notes: '',
});

// Pre-seed with the user's known accounts
const initialData: Partial<Record<Platform, Partial<Integration>>> = {
  rss_com: {
    handle: 'rethinking-approaches-to-the-study-of-electoral-politics-and-democratisation-in-africa',
    profile_url: 'https://dashboard.rss.com/podcasts/rethinking-approaches-to-the-study-of-electoral-politics-and-democratisation-in-africa',
    feed_url: 'https://media.rss.com/rethinking-approaches-to-the-study-of-electoral-politics-and-democratisation-in-africa/feed.xml',
    connected: true,
    display_name: 'Rethinking Approaches to Electoral Politics & Democratisation in Africa',
  },
  codeadx: {
    handle: 'worldclassscholars',
    profile_url: 'https://app.codeadx.com/podcaster/deals',
    connected: true,
    display_name: 'WCS CodeADX Deals Account',
    auto_publish: false,
  },
};

export default function Integrations() {
  const { user } = useAuth();
  const [integrations, setIntegrations] = useState<Record<Platform, Integration>>(
    () => {
      const init = {} as Record<Platform, Integration>;
      (Object.keys(platformMeta) as Platform[]).forEach(p => {
        init[p] = { ...defaultIntegration(p), ...(initialData[p] ?? {}) };
      });
      return init;
    }
  );
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Platform | null>(null);
  const [editDraft, setEditDraft] = useState<Integration | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState<Platform | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [showFeedUrl, setShowFeedUrl] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!user) return;
    supabase.from('platform_integrations').select('*').eq('user_id', user.id).then(({ data }) => {
      if (data && data.length > 0) {
        setIntegrations(prev => {
          const next = { ...prev };
          data.forEach(row => {
            if (row.platform in platformMeta) {
              next[row.platform as Platform] = {
                id: row.id,
                platform: row.platform,
                display_name: row.display_name || platformMeta[row.platform as Platform].label,
                handle: row.handle ?? '',
                profile_url: row.profile_url ?? '',
                feed_url: row.feed_url ?? '',
                connected: row.connected ?? false,
                auto_publish: row.auto_publish ?? false,
                notes: row.notes ?? '',
                last_synced_at: row.last_synced_at,
              };
            }
          });
          return next;
        });
      }
      setLoading(false);
    });
  }, [user]);

  function openEdit(platform: Platform) {
    setEditing(platform);
    setEditDraft({ ...integrations[platform] });
  }

  async function saveIntegration() {
    if (!editDraft || !editing || !user) return;
    setSaving(true);
    const record = {
      user_id: user.id,
      platform: editing,
      display_name: editDraft.display_name,
      handle: editDraft.handle,
      profile_url: editDraft.profile_url,
      feed_url: editDraft.feed_url,
      connected: !!(editDraft.handle || editDraft.profile_url),
      auto_publish: editDraft.auto_publish,
      notes: editDraft.notes,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('platform_integrations')
      .upsert({ ...record }, { onConflict: 'user_id,platform' });
    if (!error) {
      setIntegrations(prev => ({
        ...prev,
        [editing]: {
          ...editDraft,
          connected: !!(editDraft.handle || editDraft.profile_url),
        },
      }));
    }
    setSaving(false);
    setEditing(null);
    setEditDraft(null);
  }

  async function simulateSync(platform: Platform) {
    setSyncing(platform);
    await new Promise(r => setTimeout(r, 1500));
    const now = new Date().toISOString();
    await supabase.from('platform_integrations')
      .update({ last_synced_at: now })
      .eq('user_id', user!.id).eq('platform', platform);
    setIntegrations(prev => ({ ...prev, [platform]: { ...prev[platform], last_synced_at: now } }));
    setSyncing(null);
  }

  function copyFeedUrl(platform: Platform) {
    const url = integrations[platform].feed_url || integrations[platform].profile_url;
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(platform);
    setTimeout(() => setCopied(null), 2000);
  }

  const connectedCount = Object.values(integrations).filter(i => i.connected).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: 'rgba(0,212,255,0.3)', borderTopColor: '#00d4ff' }} />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Settings</div>
          <h1 className="text-2xl font-bold text-chrome-100">Integrations</h1>
          <p className="text-chrome-muted text-sm mt-1">
            Connect your RSS.com account and social platforms so WCS PodStudio can generate targeted marketing copy and track distribution.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
          style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
          <div className="w-2 h-2 rounded-full bg-success" style={{ boxShadow: '0 0 6px rgba(16,185,129,0.8)' }} />
          <span className="text-success font-semibold">{connectedCount} connected</span>
          <span className="text-chrome-muted">/ {Object.keys(platformMeta).length} platforms</span>
        </div>
      </div>

      {/* Quick RSS.com callout if connected */}
      {integrations.rss_com.connected && (
        <div className="glass-card p-5 flex flex-wrap items-center gap-4"
          style={{ borderLeft: '3px solid rgba(245,158,11,0.6)' }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)' }}>
            <Rss className="w-5 h-5 text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-chrome-100 text-sm truncate">
                {integrations.rss_com.display_name || 'RSS.com Show'}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(16,185,129,0.08)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                Connected
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-mono text-[11px] text-amber-400 truncate max-w-sm">
                {integrations.rss_com.feed_url || integrations.rss_com.profile_url}
              </span>
              <button onClick={() => copyFeedUrl('rss_com')} className="btn-ghost p-1 flex-shrink-0">
                {copied === 'rss_com' ? <CheckCircle className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <a href="https://dashboard.rss.com/podcasts/rethinking-approaches-to-the-study-of-electoral-politics-and-democratisation-in-africa"
              target="_blank" rel="noopener noreferrer"
              className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5">
              <ExternalLink className="w-3 h-3" /> Open Dashboard
            </a>
            <button className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
              disabled={syncing === 'rss_com'}
              onClick={() => simulateSync('rss_com')}>
              <RefreshCw className={`w-3 h-3 ${syncing === 'rss_com' ? 'animate-spin' : ''}`} />
              {syncing === 'rss_com' ? 'Syncing…' : 'Sync Now'}
            </button>
          </div>
        </div>
      )}

      {/* Platform sections */}
      {categoryOrder.map(category => (
        <div key={category.key}>
          <div className="flex items-center gap-3 mb-4">
            <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500">{category.label}</div>
            <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />
            <span className="text-[10px] text-chrome-500">
              {category.platforms.filter(p => integrations[p]?.connected).length}/{category.platforms.length} connected
            </span>
          </div>
          <div className="space-y-2">
            {category.platforms.map(platform => {
              const meta = platformMeta[platform];
              const integ = integrations[platform];
              const Icon = meta.icon;
              const isConnected = integ.connected;
              const isSyncing = syncing === platform;

              return (
                <div key={platform}
                  className="glass-card p-4 flex flex-wrap items-center gap-4 transition-smooth"
                  style={{
                    borderLeft: isConnected ? `3px solid ${meta.color}60` : '3px solid transparent',
                  }}>
                  {/* Icon */}
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: meta.bg, border: `1px solid ${meta.color}20` }}>
                    <Icon className="w-5 h-5" style={{ color: meta.color }} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-chrome-200 text-sm">{meta.label}</span>
                      {isConnected ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                          style={{ background: 'rgba(16,185,129,0.08)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                          <span className="inline-block w-1.5 h-1.5 rounded-full mr-1.5 bg-success" style={{ boxShadow: '0 0 4px rgba(16,185,129,0.8)' }} />
                          Connected
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                          style={{ background: 'rgba(255,255,255,0.04)', color: '#8899b0', border: '1px solid rgba(255,255,255,0.07)' }}>
                          Not connected
                        </span>
                      )}
                      {integ.auto_publish && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                          style={{ background: 'rgba(0,212,255,0.06)', color: '#00d4ff', border: '1px solid rgba(0,212,255,0.15)' }}>
                          Auto-publish on
                        </span>
                      )}
                    </div>
                    {isConnected && integ.handle && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-xs font-mono text-chrome-muted truncate max-w-xs">{integ.handle}</span>
                        {integ.profile_url && (
                          <a href={integ.profile_url} target="_blank" rel="noopener noreferrer"
                            className="flex-shrink-0 text-chrome-500 hover:text-cyan-400 transition-smooth">
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                    {!isConnected && (
                      <div className="text-xs text-chrome-500 mt-0.5">{meta.help}</div>
                    )}
                    {isConnected && integ.last_synced_at && (
                      <div className="text-[10px] text-chrome-500 mt-0.5">
                        Last synced: {new Date(integ.last_synced_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {isConnected && (
                      <button className="btn-ghost p-1.5" disabled={isSyncing}
                        onClick={() => simulateSync(platform)} title="Sync now">
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-cyan-400' : ''}`} />
                      </button>
                    )}
                    <button
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-smooth"
                      style={{
                        background: isConnected ? 'rgba(255,255,255,0.04)' : `${meta.color}12`,
                        color: isConnected ? '#8899b0' : meta.color,
                        border: `1px solid ${isConnected ? 'rgba(255,255,255,0.07)' : meta.color + '30'}`,
                      }}
                      onClick={() => openEdit(platform)}>
                      {isConnected ? <><Edit3 className="w-3 h-3" /> Edit</> : <><Plus className="w-3 h-3" /> Connect</>}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* How it's used callout */}
      <div className="glass-card p-5 space-y-3">
        <h3 className="font-semibold text-chrome-100 text-sm flex items-center gap-2">
          <Zap className="w-4 h-4 text-cyan-500" /> How integrations power your marketing
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'AI-targeted copy', desc: 'The Marketing AI uses your handles to pre-fill platform-specific post templates', color: '#00d4ff' },
            { label: 'One-click share', desc: 'Episode pages show deep-link share buttons to your connected profiles', color: '#a855f7' },
            { label: 'RSS feed monitoring', desc: 'WCS PodStudio syncs your RSS.com feed to track episode distribution status', color: '#f59e0b' },
            { label: 'Affiliate link attribution', desc: 'Referral links can be auto-appended to platform-specific share URLs', color: '#10b981' },
          ].map(item => (
            <div key={item.label} className="p-3 rounded-xl"
              style={{ background: `${item.color}06`, border: `1px solid ${item.color}15` }}>
              <div className="text-xs font-semibold mb-1" style={{ color: item.color }}>{item.label}</div>
              <p className="text-[11px] text-chrome-muted leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Edit / Connect Modal */}
      {editing && editDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(10px)' }}>
          <div className="w-full max-w-lg rounded-2xl relative overflow-hidden"
            style={{ background: 'linear-gradient(145deg, #1a1f2e 0%, #111520 100%)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 24px 64px rgba(0,0,0,0.85)' }}>

            {/* Top chrome line */}
            <div className="h-px w-full"
              style={{ background: `linear-gradient(90deg, transparent, ${platformMeta[editing].color}80, transparent)` }} />

            <div className="p-6 flex items-center gap-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: platformMeta[editing].bg, border: `1px solid ${platformMeta[editing].color}25` }}>
                {(() => { const Icon = platformMeta[editing].icon; return <Icon className="w-5 h-5" style={{ color: platformMeta[editing].color }} />; })()}
              </div>
              <div>
                <div className="text-xs font-semibold tracking-widest uppercase mb-0.5"
                  style={{ color: platformMeta[editing].color }}>
                  {editDraft.connected ? 'Edit Connection' : 'Connect Platform'}
                </div>
                <h2 className="text-lg font-bold text-chrome-100">{platformMeta[editing].label}</h2>
              </div>
              <button className="ml-auto btn-ghost p-1.5" onClick={() => { setEditing(null); setEditDraft(null); }}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Help text */}
              {platformMeta[editing].help && (
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl text-xs"
                  style={{ background: `${platformMeta[editing].color}08`, border: `1px solid ${platformMeta[editing].color}20` }}>
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: platformMeta[editing].color }} />
                  <span className="text-chrome-muted">{platformMeta[editing].help}</span>
                </div>
              )}

              <div>
                <label className="label">Handle / Username</label>
                <input className="input" placeholder={platformMeta[editing].placeholder_handle}
                  value={editDraft.handle}
                  onChange={e => setEditDraft(d => d ? { ...d, handle: e.target.value } : d)} />
              </div>

              <div>
                <label className="label">Profile / Show URL</label>
                <input className="input" type="url" placeholder={platformMeta[editing].placeholder_url}
                  value={editDraft.profile_url}
                  onChange={e => setEditDraft(d => d ? { ...d, profile_url: e.target.value } : d)} />
              </div>

              {platformMeta[editing].feed_field && (
                <div>
                  <label className="label">RSS Feed URL</label>
                  <input className="input font-mono text-xs" type="url"
                    placeholder="https://media.rss.com/your-show/feed.xml"
                    value={editDraft.feed_url}
                    onChange={e => setEditDraft(d => d ? { ...d, feed_url: e.target.value } : d)} />
                </div>
              )}

              {/* Display name override */}
              <div>
                <label className="label">Display Name (optional)</label>
                <input className="input" placeholder={platformMeta[editing].label}
                  value={editDraft.display_name}
                  onChange={e => setEditDraft(d => d ? { ...d, display_name: e.target.value } : d)} />
              </div>

              {/* Auto-publish toggle */}
              <div className="flex items-center justify-between p-3 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div>
                  <div className="text-xs font-semibold text-chrome-200">Auto-generate copy on publish</div>
                  <div className="text-[11px] text-chrome-muted">AI will create platform-specific post copy when you publish an episode</div>
                </div>
                <button
                  className="relative w-10 h-5 rounded-full transition-smooth flex-shrink-0"
                  style={{
                    background: editDraft.auto_publish ? `linear-gradient(135deg, ${platformMeta[editing].color}, ${platformMeta[editing].color}99)` : 'rgba(255,255,255,0.08)',
                    boxShadow: editDraft.auto_publish ? `0 0 10px ${platformMeta[editing].color}40` : 'none',
                  }}
                  onClick={() => setEditDraft(d => d ? { ...d, auto_publish: !d.auto_publish } : d)}>
                  <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all duration-300"
                    style={{ left: editDraft.auto_publish ? '22px' : '2px', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />
                </button>
              </div>

              <div>
                <label className="label">Notes</label>
                <input className="input" placeholder="Optional — e.g. admin handle, secondary account…"
                  value={editDraft.notes}
                  onChange={e => setEditDraft(d => d ? { ...d, notes: e.target.value } : d)} />
              </div>
            </div>

            <div className="flex gap-3 p-6 pt-0">
              <button className="btn-secondary flex-1" onClick={() => { setEditing(null); setEditDraft(null); }}>Cancel</button>
              <button
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-smooth disabled:opacity-50"
                disabled={saving}
                onClick={saveIntegration}
                style={{
                  background: `linear-gradient(135deg, ${platformMeta[editing].color} 0%, ${platformMeta[editing].color}cc 100%)`,
                  color: '#0a0b0f',
                  boxShadow: saving ? 'none' : `0 0 16px ${platformMeta[editing].color}35`,
                }}>
                {saving
                  ? <div className="w-4 h-4 border-2 border-graphite-200/30 border-t-graphite-200 rounded-full animate-spin" />
                  : <><Save className="w-4 h-4" /> Save Connection</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
