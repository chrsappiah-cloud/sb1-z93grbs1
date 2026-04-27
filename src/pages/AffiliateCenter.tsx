import { useEffect, useState } from 'react';
import {
  Link2, TrendingUp, DollarSign, Users, Plus, Copy, ExternalLink,
  CheckCircle, Clock, XCircle, ChevronDown, BarChart2, Zap, Tag,
  ArrowUpRight, Shield, Percent, Star, ShoppingBag, RefreshCw,
  Package, Sparkles, BadgeCheck, ChevronRight
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface Partner { id: string; name: string; commission_default_pct: number; status: string; }
interface Offer {
  id: string; title: string; description: string; destination_url: string;
  commission_model: string; commission_value: number; category: string;
  partner_id: string; attribution_window_days: number;
}
interface AffiliateLink {
  id: string; offer_id: string; label: string; token: string;
  clicks: number; conversions: number; total_earned: number; status: string; created_at: string;
}

const mockOffers: Offer[] = [
  { id: 'm1', title: 'WCS Dementia Care Certification', description: 'Flagship online course for care professionals', destination_url: 'https://worldclassscholars.org/courses/dementia-care', commission_model: 'percentage', commission_value: 25, category: 'course', partner_id: 'internal', attribution_window_days: 60 },
  { id: 'm2', title: 'Mental Health First Aid Toolkit', description: 'Comprehensive guide for community leaders', destination_url: 'https://worldclassscholars.org/toolkit', commission_model: 'flat', commission_value: 15, category: 'resource', partner_id: 'internal', attribution_window_days: 30 },
  { id: 'm3', title: 'Ethical Storytelling Masterclass', description: 'Advanced content creation for care narratives', destination_url: 'https://worldclassscholars.org/masterclass', commission_model: 'percentage', commission_value: 20, category: 'course', partner_id: 'internal', attribution_window_days: 45 },
  { id: 'm4', title: 'Disability Inclusion Consulting', description: 'Organisational consulting packages', destination_url: 'https://worldclassscholars.org/consulting', commission_model: 'percentage', commission_value: 10, category: 'service', partner_id: 'internal', attribution_window_days: 90 },
];

const mockLinks: AffiliateLink[] = [
  { id: 'l1', offer_id: 'm1', label: 'Episode 12 CTA', token: 'wcs-ep12-dem', clicks: 342, conversions: 18, total_earned: 1260, status: 'active', created_at: '2026-04-01T00:00:00Z' },
  { id: 'l2', offer_id: 'm3', label: 'Newsletter April', token: 'wcs-nl-apr', clicks: 189, conversions: 9, total_earned: 630, status: 'active', created_at: '2026-04-10T00:00:00Z' },
  { id: 'l3', offer_id: 'm2', label: 'Social bio link', token: 'wcs-bio-tk', clicks: 97, conversions: 4, total_earned: 60, status: 'active', created_at: '2026-03-22T00:00:00Z' },
  { id: 'l4', offer_id: 'm4', label: 'Podcast footer', token: 'wcs-pod-ft', clicks: 56, conversions: 2, total_earned: 400, status: 'active', created_at: '2026-04-18T00:00:00Z' },
];

const categoryColors: Record<string, { bg: string; color: string }> = {
  course:   { bg: 'rgba(0,212,255,0.08)', color: '#00d4ff' },
  resource: { bg: 'rgba(245,158,11,0.08)', color: '#f59e0b' },
  service:  { bg: 'rgba(168,85,247,0.08)', color: '#a855f7' },
  general:  { bg: 'rgba(200,214,229,0.08)', color: '#8899b0' },
};

const conversionMonths = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
const conversionData = [5, 9, 7, 14, 11, 18];
const maxConv = Math.max(...conversionData);

// CodeADX mock deals pulled from the podcaster deals page
interface CodeADXDeal {
  id: string; brand: string; category: string; description: string;
  promo_code: string; commission_pct: number; status: 'active' | 'pending' | 'expired';
  clicks: number; sales: number; earned: number; deal_url: string;
  logo_color: string;
}

const mockCodeADXDeals: CodeADXDeal[] = [
  { id: 'd1', brand: 'EcoLiving Store', category: 'Lifestyle', description: 'Sustainable home goods and eco-friendly products', promo_code: 'WCS15', commission_pct: 15, status: 'active', clicks: 124, sales: 9, earned: 87.50, deal_url: 'https://app.codeadx.com/podcaster/deals', logo_color: '#10b981' },
  { id: 'd2', brand: 'MindSpace Books', category: 'Education', description: 'Mental health and wellbeing literature', promo_code: 'SCHOLARS20', commission_pct: 20, status: 'active', clicks: 88, sales: 14, earned: 143.00, deal_url: 'https://app.codeadx.com/podcaster/deals', logo_color: '#00d4ff' },
  { id: 'd3', brand: 'CareKit Pro', category: 'Health & Care', description: 'Professional care planning tools and resources', promo_code: 'WCSCARE', commission_pct: 18, status: 'active', clicks: 61, sales: 7, earned: 126.00, deal_url: 'https://app.codeadx.com/podcaster/deals', logo_color: '#f59e0b' },
  { id: 'd4', brand: 'AfriQual Courses', category: 'Education', description: 'African politics and democracy e-learning platform', promo_code: 'WCS10', commission_pct: 10, status: 'pending', clicks: 0, sales: 0, earned: 0, deal_url: 'https://app.codeadx.com/podcaster/deals', logo_color: '#a855f7' },
];

export default function AffiliateCenter() {
  const { user } = useAuth();
  const [tab, setTab] = useState<'overview' | 'links' | 'offers' | 'codeadx'>('overview');
  const [codeadxDeals] = useState<CodeADXDeal[]>(mockCodeADXDeals);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [syncingCodeADX, setSyncingCodeADX] = useState(false);

  const codeadxEarned = codeadxDeals.reduce((s, d) => s + d.earned, 0);
  const codeadxSales = codeadxDeals.reduce((s, d) => s + d.sales, 0);

  async function syncCodeADX() {
    setSyncingCodeADX(true);
    await new Promise(r => setTimeout(r, 1800));
    setSyncingCodeADX(false);
  }

  function copyPromoCode(code: string) {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }
  const [links, setLinks] = useState<AffiliateLink[]>(mockLinks);
  const [copied, setCopied] = useState<string | null>(null);
  const [showCreateLink, setShowCreateLink] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [creating, setCreating] = useState(false);

  const totalEarned = links.reduce((s, l) => s + l.total_earned, 0);
  const totalClicks = links.reduce((s, l) => s + l.clicks, 0);
  const totalConversions = links.reduce((s, l) => s + l.conversions, 0);
  const convRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(1) : '0.0';

  function copyLink(token: string) {
    const url = `https://go.wcs.fm/${token}`;
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(token);
    setTimeout(() => setCopied(null), 2000);
  }

  async function createLink() {
    if (!selectedOffer || !user) return;
    setCreating(true);
    await new Promise(r => setTimeout(r, 800));
    const offer = mockOffers.find(o => o.id === selectedOffer);
    const token = `wcs-${Math.random().toString(36).slice(2, 7)}`;
    setLinks(prev => [{
      id: `l${Date.now()}`, offer_id: selectedOffer,
      label: linkLabel || (offer?.title ?? 'New Link'),
      token, clicks: 0, conversions: 0, total_earned: 0,
      status: 'active', created_at: new Date().toISOString()
    }, ...prev]);
    setCreating(false);
    setShowCreateLink(false);
    setSelectedOffer('');
    setLinkLabel('');
    setTab('links');
  }

  const offerForLink = (id: string) => mockOffers.find(o => o.id === id);

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Revenue</div>
          <h1 className="text-2xl font-bold text-chrome-100">Affiliate Center</h1>
          <p className="text-chrome-muted text-sm mt-1">Track referrals, manage links, and monitor commissions.</p>
        </div>
        <button className="btn-primary flex items-center gap-2 text-sm" onClick={() => setShowCreateLink(true)}>
          <Plus className="w-4 h-4" /> Generate Link
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Earned', value: `$${totalEarned.toLocaleString()}`, icon: DollarSign, color: '#f59e0b', glow: 'rgba(245,158,11,0.15)', change: '+22%' },
          { label: 'Total Clicks', value: totalClicks.toLocaleString(), icon: TrendingUp, color: '#00d4ff', glow: 'rgba(0,212,255,0.15)', change: '+15%' },
          { label: 'Conversions', value: totalConversions.toString(), icon: CheckCircle, color: '#10b981', glow: 'rgba(16,185,129,0.15)', change: '+8%' },
          { label: 'Conv. Rate', value: `${convRate}%`, icon: Percent, color: '#a855f7', glow: 'rgba(168,85,247,0.15)', change: '+1.2%' },
        ].map(({ label, value, icon: Icon, color, glow, change }) => (
          <div key={label} className="stat-card overflow-hidden">
            <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full pointer-events-none"
              style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)`, opacity: 0.25 }} />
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
      <div className="flex gap-1 p-1 rounded-xl w-fit flex-wrap" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {([
          { id: 'overview', label: 'Overview' },
          { id: 'links', label: 'My Links' },
          { id: 'offers', label: 'WCS Offers' },
          { id: 'codeadx', label: 'CodeADX Deals' },
        ] as const).map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-smooth flex items-center gap-1.5"
            style={{
              background: tab === t.id
                ? t.id === 'codeadx'
                  ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                  : 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)'
                : 'transparent',
              color: tab === t.id ? '#0a0b0f' : '#8899b0',
              boxShadow: tab === t.id
                ? t.id === 'codeadx' ? '0 0 12px rgba(245,158,11,0.35)' : '0 0 12px rgba(0,212,255,0.25)'
                : 'none',
            }}>
            {t.id === 'codeadx' && <ShoppingBag className="w-3.5 h-3.5" />}
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="grid lg:grid-cols-5 gap-5">
          {/* Conversion chart */}
          <div className="glass-card p-6 lg:col-span-3">
            <h2 className="font-semibold text-chrome-100 mb-5 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-cyan-500" /> Monthly Conversions
            </h2>
            <div className="flex items-end gap-3 h-40">
              {conversionData.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                  <div className="relative w-full rounded-t-md transition-all duration-500 group-hover:brightness-125"
                    style={{
                      height: `${(v / maxConv) * 130}px`,
                      background: i === conversionData.length - 1
                        ? 'linear-gradient(to top, #f59e0b, #fbbf24)'
                        : 'linear-gradient(to top, rgba(0,212,255,0.4), rgba(0,212,255,0.7))',
                      boxShadow: i === conversionData.length - 1 ? '0 0 12px rgba(245,158,11,0.4)' : 'none',
                    }}>
                    <div className="absolute -top-7 left-1/2 -translate-x-1/2 text-xs font-bold text-chrome-200 opacity-0 group-hover:opacity-100 transition-smooth">{v}</div>
                  </div>
                  <span className="text-[10px] text-chrome-500">{conversionMonths[i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Top performers */}
          <div className="glass-card p-6 lg:col-span-2">
            <h2 className="font-semibold text-chrome-100 mb-4 flex items-center gap-2">
              <Star className="w-4 h-4 text-gold-400" /> Top Links
            </h2>
            <div className="space-y-3">
              {[...links].sort((a, b) => b.total_earned - a.total_earned).slice(0, 4).map((lnk, i) => {
                const offer = offerForLink(lnk.offer_id);
                return (
                  <div key={lnk.id} className="flex items-center gap-3 p-2.5 rounded-lg"
                    style={{ background: i === 0 ? 'rgba(245,158,11,0.06)' : 'rgba(255,255,255,0.02)', border: `1px solid ${i === 0 ? 'rgba(245,158,11,0.2)' : 'transparent'}` }}>
                    <span className="text-sm font-bold w-5 flex-shrink-0 text-center"
                      style={{ color: i === 0 ? '#f59e0b' : 'rgba(200,214,229,0.25)' }}>{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-chrome-200 truncate">{lnk.label}</div>
                      <div className="text-[10px] text-chrome-500 truncate">{offer?.title ?? '—'}</div>
                    </div>
                    <span className="text-xs font-bold text-gold-400">${lnk.total_earned.toLocaleString()}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compliance note */}
          <div className="glass-card p-5 lg:col-span-5 flex items-start gap-4"
            style={{ borderLeft: '3px solid rgba(0,212,255,0.4)' }}>
            <Shield className="w-5 h-5 text-cyan-500 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-chrome-200 mb-1">FTC Disclosure Reminder</div>
              <p className="text-xs text-chrome-muted leading-relaxed">All affiliate links must include a clear disclosure statement. WCS recommends adding "This episode contains affiliate links — we may earn a commission at no extra cost to you" at the beginning of episode show notes and near any in-content CTA blocks.</p>
            </div>
          </div>
        </div>
      )}

      {/* Links Tab */}
      {tab === 'links' && (
        <div className="space-y-3">
          {links.length === 0 && (
            <div className="glass-card p-10 text-center">
              <Link2 className="w-10 h-10 text-chrome-muted mx-auto mb-3 opacity-30" />
              <p className="text-chrome-muted text-sm">No links yet. Generate your first affiliate link above.</p>
            </div>
          )}
          {links.map(lnk => {
            const offer = offerForLink(lnk.offer_id);
            const cat = categoryColors[offer?.category ?? 'general'];
            return (
              <div key={lnk.id} className="glass-card p-4 flex flex-wrap items-center gap-4 group glass-card-hover">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-chrome-200">{lnk.label}</span>
                    {offer && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: cat.bg, color: cat.color }}>
                        {offer.category}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-chrome-500 truncate">{offer?.title ?? '—'}</div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <span className="font-mono text-[11px] text-cyan-500 bg-cyan-500/5 px-2 py-0.5 rounded">
                      go.wcs.fm/{lnk.token}
                    </span>
                    <button onClick={() => copyLink(lnk.token)}
                      className="p-1 rounded transition-smooth text-chrome-500 hover:text-cyan-400">
                      {copied === lnk.token ? <CheckCircle className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <a href="#" className="p-1 rounded transition-smooth text-chrome-500 hover:text-cyan-400">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-6 flex-shrink-0">
                  <div className="text-center">
                    <div className="text-sm font-bold text-chrome-100">{lnk.clicks.toLocaleString()}</div>
                    <div className="text-[10px] text-chrome-500">Clicks</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-bold text-chrome-100">{lnk.conversions}</div>
                    <div className="text-[10px] text-chrome-500">Converted</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm font-bold text-gold-400">${lnk.total_earned.toLocaleString()}</div>
                    <div className="text-[10px] text-chrome-500">Earned</div>
                  </div>
                  <div className="px-2 py-1 rounded-lg text-[10px] font-semibold"
                    style={{ background: 'rgba(16,185,129,0.08)', color: '#10b981', border: '1px solid rgba(16,185,129,0.15)' }}>
                    Active
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Offers Tab */}
      {tab === 'offers' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-2 gap-4">
          {mockOffers.map(offer => {
            const cat = categoryColors[offer.category] ?? categoryColors.general;
            return (
              <div key={offer.id} className="glass-card p-5 glass-card-hover flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: cat.bg, color: cat.color }}>
                        {offer.category}
                      </span>
                    </div>
                    <h3 className="font-semibold text-chrome-100 text-sm leading-tight">{offer.title}</h3>
                    <p className="text-xs text-chrome-muted mt-1">{offer.description}</p>
                  </div>
                  <div className="flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: cat.bg, border: `1px solid ${cat.color}30` }}>
                    <Tag className="w-4 h-4" style={{ color: cat.color }} />
                  </div>
                </div>
                <div className="flex items-center gap-4 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <div>
                    <div className="text-sm font-bold text-gold-400">
                      {offer.commission_model === 'percentage' ? `${offer.commission_value}%` : `$${offer.commission_value}`}
                    </div>
                    <div className="text-[10px] text-chrome-500 capitalize">{offer.commission_model} commission</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-chrome-200">{offer.attribution_window_days}d</div>
                    <div className="text-[10px] text-chrome-500">Attribution window</div>
                  </div>
                  <div className="flex-1" />
                  <button className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
                    onClick={() => { setSelectedOffer(offer.id); setShowCreateLink(true); }}>
                    <Link2 className="w-3 h-3" /> Get Link
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CodeADX Deals Tab */}
      {tab === 'codeadx' && (
        <div className="space-y-5">
          {/* CodeADX connection banner */}
          <div className="glass-card p-5 flex flex-wrap items-center gap-4"
            style={{ borderLeft: '3px solid rgba(245,158,11,0.6)', background: 'rgba(245,158,11,0.03)' }}>
            <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)' }}>
              <ShoppingBag className="w-6 h-6 text-amber-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-chrome-100">CodeADX Promo Code Marketplace</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(16,185,129,0.08)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                  Connected
                </span>
              </div>
              <p className="text-xs text-chrome-muted mt-0.5">
                Earn 15–20% commission every time a listener buys using your promo code. Synced from
                <a href="https://app.codeadx.com/podcaster/deals" target="_blank" rel="noopener noreferrer"
                  className="text-amber-400 hover:underline ml-1">app.codeadx.com/podcaster/deals</a>
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="text-right mr-2">
                <div className="text-lg font-bold text-amber-400">£{codeadxEarned.toFixed(2)}</div>
                <div className="text-[10px] text-chrome-500">{codeadxSales} sales · all time</div>
              </div>
              <button className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
                disabled={syncingCodeADX} onClick={syncCodeADX}>
                <RefreshCw className={`w-3 h-3 ${syncingCodeADX ? 'animate-spin' : ''}`} />
                {syncingCodeADX ? 'Syncing…' : 'Sync Deals'}
              </button>
              <a href="https://app.codeadx.com/podcaster/deals" target="_blank" rel="noopener noreferrer"
                className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5">
                <ExternalLink className="w-3 h-3" /> Open Dashboard
              </a>
            </div>
          </div>

          {/* My deals page link */}
          <div className="glass-card p-4 flex items-center gap-4"
            style={{ background: 'rgba(0,212,255,0.03)', border: '1px solid rgba(0,212,255,0.1)' }}>
            <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            <div className="flex-1">
              <div className="text-xs font-semibold text-chrome-200">Your MyDeals.Page</div>
              <div className="font-mono text-xs text-cyan-400 mt-0.5">https://mydeals.page/worldclassscholars</div>
            </div>
            <button className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
              onClick={() => { navigator.clipboard.writeText('https://mydeals.page/worldclassscholars').catch(() => {}); }}>
              <Copy className="w-3 h-3" /> Copy Link
            </button>
            <a href="https://mydeals.page/worldclassscholars" target="_blank" rel="noopener noreferrer"
              className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5">
              <ExternalLink className="w-3 h-3" /> View Page
            </a>
          </div>

          {/* Summary stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Active Deals', value: codeadxDeals.filter(d => d.status === 'active').length.toString(), color: '#10b981' },
              { label: 'Total Sales', value: codeadxSales.toString(), color: '#00d4ff' },
              { label: 'Total Earned', value: `£${codeadxEarned.toFixed(2)}`, color: '#f59e0b' },
              { label: 'Avg Commission', value: `${Math.round(codeadxDeals.filter(d => d.status === 'active').reduce((s, d) => s + d.commission_pct, 0) / Math.max(1, codeadxDeals.filter(d => d.status === 'active').length))}%`, color: '#a855f7' },
            ].map(s => (
              <div key={s.label} className="glass-card p-4 text-center">
                <div className="text-xl font-bold" style={{ color: s.color }}>{s.value}</div>
                <div className="text-[11px] text-chrome-muted mt-0.5">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Deal cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-chrome-200">Your Active Deals</h3>
              <a href="https://app.codeadx.com/podcaster/deals" target="_blank" rel="noopener noreferrer"
                className="text-xs text-amber-400 hover:underline flex items-center gap-1">
                Browse more deals <ChevronRight className="w-3 h-3" />
              </a>
            </div>
            {codeadxDeals.map(deal => (
              <div key={deal.id} className="glass-card p-4 flex flex-wrap items-center gap-4 glass-card-hover"
                style={{ borderLeft: `3px solid ${deal.status === 'active' ? deal.logo_color + '60' : 'transparent'}` }}>
                {/* Brand icon */}
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-sm"
                  style={{ background: `${deal.logo_color}12`, border: `1px solid ${deal.logo_color}25`, color: deal.logo_color }}>
                  {deal.brand.slice(0, 2).toUpperCase()}
                </div>
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-chrome-200 text-sm">{deal.brand}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{ background: `${deal.logo_color}10`, color: deal.logo_color, border: `1px solid ${deal.logo_color}20` }}>
                      {deal.category}
                    </span>
                    {deal.status === 'pending' && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                        style={{ background: 'rgba(245,158,11,0.08)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.2)' }}>
                        Pending approval
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-chrome-muted mt-0.5">{deal.description}</p>
                  {/* Promo code */}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[11px] text-chrome-500">Promo code:</span>
                    <div className="flex items-center gap-1.5">
                      <code className="font-mono text-xs font-bold px-2 py-0.5 rounded"
                        style={{ background: `${deal.logo_color}10`, color: deal.logo_color, border: `1px solid ${deal.logo_color}20`, letterSpacing: '0.05em' }}>
                        {deal.promo_code}
                      </code>
                      <button onClick={() => copyPromoCode(deal.promo_code)}
                        className="p-1 rounded transition-smooth text-chrome-500 hover:text-amber-400">
                        {copiedCode === deal.promo_code
                          ? <BadgeCheck className="w-3.5 h-3.5 text-success" />
                          : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
                {/* Stats */}
                {deal.status === 'active' ? (
                  <div className="flex items-center gap-5 flex-shrink-0">
                    <div className="text-center">
                      <div className="text-sm font-bold text-chrome-100">{deal.clicks}</div>
                      <div className="text-[10px] text-chrome-500">Clicks</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-bold text-chrome-100">{deal.sales}</div>
                      <div className="text-[10px] text-chrome-500">Sales</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-bold text-amber-400">£{deal.earned.toFixed(2)}</div>
                      <div className="text-[10px] text-chrome-500">Earned</div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm font-bold" style={{ color: deal.logo_color }}>{deal.commission_pct}%</div>
                      <div className="text-[10px] text-chrome-500">Commission</div>
                    </div>
                    <a href={deal.deal_url} target="_blank" rel="noopener noreferrer"
                      className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5">
                      <ExternalLink className="w-3 h-3" /> Manage
                    </a>
                  </div>
                ) : (
                  <div className="flex-shrink-0">
                    <a href="https://app.codeadx.com/podcaster/deals" target="_blank" rel="noopener noreferrer"
                      className="text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-smooth"
                      style={{ background: 'rgba(245,158,11,0.08)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.2)' }}>
                      <ExternalLink className="w-3 h-3" /> Approve on CodeADX
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* How it works */}
          <div className="glass-card p-5 space-y-3"
            style={{ borderLeft: '3px solid rgba(0,212,255,0.3)' }}>
            <h3 className="font-semibold text-chrome-100 text-sm flex items-center gap-2">
              <Package className="w-4 h-4 text-cyan-500" /> How CodeADX Works
            </h3>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { step: '1', label: 'Choose a deal', desc: 'Browse brands on CodeADX that align with your podcast theme and audience', color: '#f59e0b' },
                { step: '2', label: 'Share your code', desc: 'Mention your personalised promo code in episodes, show notes, and social posts', color: '#00d4ff' },
                { step: '3', label: 'Earn commission', desc: 'Receive 15–20% commission every time a listener buys using your code', color: '#10b981' },
              ].map(s => (
                <div key={s.step} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5"
                    style={{ background: `${s.color}15`, color: s.color, border: `1px solid ${s.color}30` }}>
                    {s.step}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-chrome-200">{s.label}</div>
                    <div className="text-[11px] text-chrome-muted mt-0.5 leading-relaxed">{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <span className="text-xs text-chrome-muted">Because RSS.com partners with CodeADX, you can also manage deals directly from your RSS.com dashboard.</span>
              <a href="https://app.codeadx.com/podcaster/deals" target="_blank" rel="noopener noreferrer"
                className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5 flex-shrink-0 ml-4">
                <ShoppingBag className="w-3 h-3" /> Browse All Deals
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Create Link Modal */}
      {showCreateLink && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-md rounded-2xl relative overflow-hidden"
            style={{ background: 'linear-gradient(145deg, #1a1f2e 0%, #111520 100%)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 60px rgba(0,0,0,0.8)' }}>
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(245,158,11,0.6), transparent)' }} />
            <div className="p-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="text-xs font-semibold tracking-widest uppercase text-gold-400 mb-0.5">New Referral</div>
              <h2 className="text-lg font-bold text-chrome-100">Generate Affiliate Link</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Select Offer *</label>
                <div className="relative">
                  <select className="input pr-8 appearance-none" value={selectedOffer} onChange={e => setSelectedOffer(e.target.value)}>
                    <option value="">Choose an offer...</option>
                    {mockOffers.map(o => <option key={o.id} value={o.id}>{o.title}</option>)}
                  </select>
                  <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-chrome-muted pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="label">Link Label</label>
                <input className="input" placeholder="e.g. Episode 15 CTA, Newsletter footer…"
                  value={linkLabel} onChange={e => setLinkLabel(e.target.value)} />
              </div>
              {selectedOffer && (() => {
                const offer = mockOffers.find(o => o.id === selectedOffer);
                if (!offer) return null;
                return (
                  <div className="px-4 py-3 rounded-xl text-sm"
                    style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-chrome-muted text-xs">Commission</span>
                      <span className="font-bold text-gold-400">
                        {offer.commission_model === 'percentage' ? `${offer.commission_value}%` : `$${offer.commission_value}`} per conversion
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-chrome-muted text-xs">Attribution</span>
                      <span className="text-chrome-200 text-xs">{offer.attribution_window_days} days</span>
                    </div>
                  </div>
                );
              })()}
            </div>
            <div className="flex gap-3 p-6 pt-0">
              <button className="btn-secondary flex-1" onClick={() => setShowCreateLink(false)}>Cancel</button>
              <button className="btn-primary flex-1 flex items-center justify-center gap-2"
                disabled={!selectedOffer || creating} onClick={createLink}>
                {creating ? (
                  <div className="w-4 h-4 border-2 border-graphite-200 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <><Zap className="w-4 h-4" /> Generate</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
