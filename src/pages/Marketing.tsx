import { useEffect, useState } from 'react';
import { Megaphone, Mail, Share2, Globe, Plus, BarChart2, Eye, MousePointer, CheckCircle, Clock, Pause, Play, CreditCard as Edit3, Trash2, ChevronDown, FileText, Zap, ArrowUpRight, Send, Image, Layers } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface Campaign {
  id: string; title: string; channel: string; status: string;
  cta_text: string; impressions: number; clicks: number; conversions: number;
  start_date: string | null; end_date: string | null; created_at: string;
}

const mockCampaigns: Campaign[] = [
  { id: 'c1', title: 'Dementia Care Series Launch', channel: 'multi', status: 'active', cta_text: 'Listen Now', impressions: 8420, clicks: 612, conversions: 34, start_date: '2026-04-01', end_date: '2026-05-15', created_at: '2026-03-25T00:00:00Z' },
  { id: 'c2', title: 'Mental Health Awareness Month', channel: 'social', status: 'active', cta_text: 'Share Episode', impressions: 5100, clicks: 387, conversions: 21, start_date: '2026-04-01', end_date: '2026-04-30', created_at: '2026-03-28T00:00:00Z' },
  { id: 'c3', title: 'April Newsletter Blast', channel: 'email', status: 'completed', cta_text: 'Read More', impressions: 3240, clicks: 298, conversions: 12, start_date: '2026-04-08', end_date: '2026-04-08', created_at: '2026-04-05T00:00:00Z' },
  { id: 'c4', title: 'Ethical Storytelling Webinar Promo', channel: 'email', status: 'draft', cta_text: 'Register Free', impressions: 0, clicks: 0, conversions: 0, start_date: '2026-05-01', end_date: '2026-05-20', created_at: '2026-04-22T00:00:00Z' },
];

const assetTemplates = [
  { type: 'social_post', icon: Share2, label: 'Social Post', desc: 'Twitter/LinkedIn/Facebook ready copy', color: '#00d4ff' },
  { type: 'email', icon: Mail, label: 'Email Copy', desc: 'Subject line + body for your list', color: '#f59e0b' },
  { type: 'landing_page', icon: Globe, label: 'Landing Page', desc: 'Episode microsite with player + CTA', color: '#a855f7' },
  { type: 'newsletter', icon: FileText, label: 'Newsletter Block', desc: 'Embeddable section for your newsletter', color: '#10b981' },
  { type: 'quote_card', icon: Image, label: 'Quote Card', desc: 'Visual quote from episode transcript', color: '#f59e0b' },
  { type: 'soundbite', icon: Play, label: 'Soundbite Clip', desc: 'Shareable 60-second audio excerpt', color: '#00d4ff' },
];

function statusConfig(status: string) {
  const map: Record<string, { bg: string; color: string; dot: string; label: string }> = {
    active:    { bg: 'rgba(16,185,129,0.08)', color: '#10b981', dot: '#10b981', label: 'Active' },
    draft:     { bg: 'rgba(200,214,229,0.06)', color: '#8899b0', dot: '#8899b0', label: 'Draft' },
    scheduled: { bg: 'rgba(0,212,255,0.08)', color: '#00d4ff', dot: '#00d4ff', label: 'Scheduled' },
    completed: { bg: 'rgba(200,214,229,0.04)', color: '#556070', dot: '#556070', label: 'Completed' },
    paused:    { bg: 'rgba(245,158,11,0.08)', color: '#f59e0b', dot: '#f59e0b', label: 'Paused' },
  };
  return map[status] ?? map.draft;
}

function channelIcon(channel: string) {
  const map: Record<string, typeof Share2> = {
    email: Mail, social: Share2, landing_page: Globe,
    newsletter: FileText, multi: Layers,
  };
  return map[channel] ?? Megaphone;
}

const channelLabels: Record<string, string> = {
  email: 'Email', social: 'Social', landing_page: 'Landing Page',
  newsletter: 'Newsletter', multi: 'Multi-Channel',
};

export default function Marketing() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>(mockCampaigns);
  const [tab, setTab] = useState<'campaigns' | 'assets' | 'templates'>('campaigns');
  const [modal, setModal] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [generated, setGenerated] = useState<Record<string, string>>({});
  const [form, setForm] = useState({ title: '', channel: 'social', cta_text: '', start_date: '', end_date: '' });
  const [saving, setSaving] = useState(false);

  const totalImpressions = campaigns.reduce((s, c) => s + c.impressions, 0);
  const totalClicks = campaigns.reduce((s, c) => s + c.clicks, 0);
  const totalConversions = campaigns.reduce((s, c) => s + c.conversions, 0);
  const avgCTR = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : '0.0';

  const sampleOutputs: Record<string, string> = {
    social_post: `[THREAD] New episode of WCS PodStudio just dropped 🎙️\n\nWe explore trauma-aware communication in dementia care — how the words we choose shape dignity and trust.\n\nKey takeaways:\n→ Person-first language matters\n→ Active listening reduces distress\n→ Small phrase changes, big impact\n\nListen now 👇\nhttps://wcs.fm/episodes/dementia-care\n\n#DementiaCare #MentalHealth #WorldClassScholars`,
    email: `Subject: New episode: Trauma-aware communication in dementia care\n\nHi [First Name],\n\nThis week on WCS PodStudio, we sit down with leading dementia care practitioners to explore how language shapes lived experience.\n\nIn this episode:\n- Why word choice changes outcomes\n- Practical scripts for care conversations\n- Resources for family caregivers\n\n[Listen Now →]\n\nWith care,\nThe WCS Team`,
    landing_page: `<hero>\n  <h1>Trauma-Aware Communication in Dementia Care</h1>\n  <p>A 42-minute deep-dive into the language of compassionate care.</p>\n  <AudioPlayer src="..." />\n  <CTA>Access Free Resources →</CTA>\n</hero>`,
    newsletter: `📻 Episode Spotlight: Dementia & Language\n\nThis month's most-shared episode explores how simple language choices transform the care experience for people living with dementia.\n\n▶ Listen (42 min) | 📄 Read Transcript | 📥 Download Resources\n\n"The words we choose are acts of care." — Episode highlight`,
    quote_card: `"Person-first language isn't just grammar — it's a declaration of dignity."\n— Episode 24: Dementia Care & Communication\n\n[Square 1080×1080 card with WCS brand colours and waveform decoration]`,
    soundbite: `[00:18:34 – 00:19:11]\n"When someone with dementia can't find the words, our job isn't to finish their sentence — it's to hold the space. That pause, that patience, is itself a form of communication."\n\nExtracted as 37-second MP3 clip, auto-captioned, optimised for Reels/Shorts.`,
  };

  async function generateAsset(type: string) {
    setGenerating(type);
    await new Promise(r => setTimeout(r, 1800));
    setGenerated(prev => ({ ...prev, [type]: sampleOutputs[type] ?? 'Content generated successfully.' }));
    setGenerating(null);
  }

  async function saveCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title) return;
    setSaving(true);
    await new Promise(r => setTimeout(r, 600));
    setCampaigns(prev => [{
      id: `c${Date.now()}`, ...form,
      status: 'draft', impressions: 0, clicks: 0, conversions: 0,
      created_at: new Date().toISOString(),
    }, ...prev]);
    setSaving(false);
    setModal(false);
    setForm({ title: '', channel: 'social', cta_text: '', start_date: '', end_date: '' });
    setTab('campaigns');
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Growth</div>
          <h1 className="text-2xl font-bold text-chrome-100">Marketing</h1>
          <p className="text-chrome-muted text-sm mt-1">Build campaigns, generate assets, and grow your audience.</p>
        </div>
        <button className="btn-primary flex items-center gap-2 text-sm" onClick={() => setModal(true)}>
          <Plus className="w-4 h-4" /> New Campaign
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Impressions', value: totalImpressions.toLocaleString(), icon: Eye, color: '#00d4ff', glow: 'rgba(0,212,255,0.15)', change: '+18%' },
          { label: 'Total Clicks', value: totalClicks.toLocaleString(), icon: MousePointer, color: '#a855f7', glow: 'rgba(168,85,247,0.15)', change: '+12%' },
          { label: 'Avg. CTR', value: `${avgCTR}%`, icon: BarChart2, color: '#10b981', glow: 'rgba(16,185,129,0.15)', change: '+1.4%' },
          { label: 'Conversions', value: totalConversions.toString(), icon: CheckCircle, color: '#f59e0b', glow: 'rgba(245,158,11,0.15)', change: '+9%' },
        ].map(({ label, value, icon: Icon, color, glow, change }) => (
          <div key={label} className="stat-card overflow-hidden">
            <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full pointer-events-none"
              style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)`, opacity: 0.2 }} />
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

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {([
          { id: 'campaigns', label: 'Campaigns' },
          { id: 'assets', label: 'Asset Generator' },
          { id: 'templates', label: 'Templates' },
        ] as const).map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-smooth"
            style={{
              background: tab === t.id ? 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' : 'transparent',
              color: tab === t.id ? '#0a0b0f' : '#8899b0',
              boxShadow: tab === t.id ? '0 0 12px rgba(0,212,255,0.25)' : 'none',
            }}>{t.label}</button>
        ))}
      </div>

      {/* Campaigns Tab */}
      {tab === 'campaigns' && (
        <div className="space-y-3">
          {campaigns.length === 0 && (
            <div className="glass-card p-10 text-center">
              <Megaphone className="w-10 h-10 text-chrome-muted mx-auto mb-3 opacity-30" />
              <p className="text-chrome-muted text-sm">No campaigns yet. Create your first one above.</p>
            </div>
          )}
          {campaigns.map(campaign => {
            const sc = statusConfig(campaign.status);
            const ChanIcon = channelIcon(campaign.channel);
            const ctr = campaign.impressions > 0 ? ((campaign.clicks / campaign.impressions) * 100).toFixed(1) : '—';
            return (
              <div key={campaign.id} className="glass-card p-5 glass-card-hover">
                <div className="flex flex-wrap items-start gap-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <ChanIcon className="w-4 h-4 text-chrome-muted" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-chrome-100 text-sm">{campaign.title}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                        style={{ background: sc.bg, color: sc.color, border: `1px solid ${sc.color}20` }}>
                        <span className="inline-block w-1.5 h-1.5 rounded-full mr-1.5" style={{ background: sc.dot, boxShadow: `0 0 5px ${sc.dot}` }} />
                        {sc.label}
                      </span>
                      <span className="text-[10px] text-chrome-500 capitalize">{channelLabels[campaign.channel] ?? campaign.channel}</span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs text-chrome-muted">
                      {campaign.start_date && <span>{campaign.start_date}</span>}
                      {campaign.cta_text && <span className="text-cyan-500">CTA: {campaign.cta_text}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-6 flex-shrink-0">
                    <div className="text-center">
                      <div className="text-sm font-bold text-chrome-100">{campaign.impressions.toLocaleString()}</div>
                      <div className="text-[10px] text-chrome-500">Impressions</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-bold text-chrome-100">{campaign.clicks.toLocaleString()}</div>
                      <div className="text-[10px] text-chrome-500">Clicks</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-bold text-chrome-100">{ctr}%</div>
                      <div className="text-[10px] text-chrome-500">CTR</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button className="btn-ghost p-1.5"><Edit3 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Asset Generator Tab */}
      {tab === 'assets' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assetTemplates.map(asset => {
            const AssetIcon = asset.icon;
            const isDone = !!generated[asset.type];
            const isGen = generating === asset.type;
            return (
              <div key={asset.type} className="glass-card p-5 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${asset.color}12`, border: `1px solid ${asset.color}25` }}>
                    <AssetIcon className="w-4 h-4" style={{ color: asset.color }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-chrome-100 text-sm">{asset.label}</h3>
                    <p className="text-xs text-chrome-muted mt-0.5">{asset.desc}</p>
                  </div>
                </div>
                {isDone ? (
                  <div className="flex-1">
                    <div className="rounded-xl p-3 font-mono text-[11px] text-chrome-muted leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto"
                      style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      {generated[asset.type]}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <button className="btn-secondary flex-1 text-xs py-2 flex items-center justify-center gap-1.5">
                        <FileText className="w-3 h-3" /> Copy
                      </button>
                      <button className="btn-ghost flex-1 text-xs py-2 flex items-center justify-center gap-1.5"
                        onClick={() => generateAsset(asset.type)}>
                        <Zap className="w-3 h-3" /> Regenerate
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="mt-auto py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-smooth"
                    disabled={isGen}
                    onClick={() => generateAsset(asset.type)}
                    style={{
                      background: isGen ? 'rgba(255,255,255,0.04)' : `${asset.color}12`,
                      border: `1px solid ${isGen ? 'rgba(255,255,255,0.06)' : asset.color + '30'}`,
                      color: isGen ? '#8899b0' : asset.color,
                    }}>
                    {isGen ? (
                      <><div className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: `${asset.color}40`, borderTopColor: asset.color }} /> Generating...</>
                    ) : (
                      <><Zap className="w-4 h-4" /> Generate with AI</>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Templates Tab */}
      {tab === 'templates' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: 'New Episode Announcement', channel: 'Email + Social', tags: ['launch', 'awareness'], uses: 24 },
            { title: 'Care Series Promotion', channel: 'Multi-channel', tags: ['care', 'series'], uses: 11 },
            { title: 'Guest Feature Spotlight', channel: 'Social', tags: ['guest', 'interview'], uses: 8 },
            { title: 'Resource Download CTA', channel: 'Email', tags: ['download', 'cta'], uses: 17 },
            { title: 'Milestone Celebration', channel: 'Social', tags: ['milestone', 'community'], uses: 5 },
            { title: 'Course Upsell Block', channel: 'Newsletter', tags: ['upsell', 'course'], uses: 19 },
          ].map(tmpl => (
            <div key={tmpl.title} className="glass-card p-5 glass-card-hover flex flex-col gap-3">
              <div>
                <h3 className="font-semibold text-chrome-100 text-sm mb-1">{tmpl.title}</h3>
                <div className="text-xs text-chrome-muted">{tmpl.channel}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tmpl.tags.map(tag => (
                  <span key={tag} className="text-[10px] px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(0,212,255,0.06)', color: '#00d4ff', border: '1px solid rgba(0,212,255,0.15)' }}>
                    {tag}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span className="text-xs text-chrome-500">{tmpl.uses} uses</span>
                <button className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5">
                  <Send className="w-3 h-3" /> Use Template
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Campaign Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-lg rounded-2xl relative overflow-hidden"
            style={{ background: 'linear-gradient(145deg, #1a1f2e 0%, #111520 100%)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 60px rgba(0,0,0,0.8)' }}>
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.5), transparent)' }} />
            <div className="p-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="text-xs font-semibold tracking-widest uppercase text-cyan-500 mb-0.5">Launch</div>
              <h2 className="text-lg font-bold text-chrome-100">New Campaign</h2>
            </div>
            <form onSubmit={saveCampaign} className="p-6 space-y-4">
              <div>
                <label className="label">Campaign Title *</label>
                <input className="input" placeholder="e.g. May Episode Launch" value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Channel</label>
                  <div className="relative">
                    <select className="input pr-8 appearance-none" value={form.channel}
                      onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}>
                      <option value="social">Social Media</option>
                      <option value="email">Email</option>
                      <option value="newsletter">Newsletter</option>
                      <option value="landing_page">Landing Page</option>
                      <option value="multi">Multi-Channel</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-chrome-muted pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="label">CTA Text</label>
                  <input className="input" placeholder="e.g. Listen Now" value={form.cta_text}
                    onChange={e => setForm(f => ({ ...f, cta_text: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Start Date</label>
                  <input className="input" type="date" value={form.start_date}
                    onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input className="input" type="date" value={form.end_date}
                    onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
                </div>
              </div>
            </form>
            <div className="flex gap-3 p-6 pt-0">
              <button className="btn-secondary flex-1" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn-primary flex-1 flex items-center justify-center gap-2"
                disabled={!form.title || saving} onClick={saveCampaign as any}>
                {saving ? <div className="w-4 h-4 border-2 border-graphite-200 border-t-transparent rounded-full animate-spin" />
                  : <><Megaphone className="w-4 h-4" /> Create Campaign</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
