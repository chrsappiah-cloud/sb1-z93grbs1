import { useEffect, useState, FormEvent } from 'react';
import { Plus, Radio, MoreHorizontal, ExternalLink, Rss, Globe, Mic, CreditCard as Edit2, Trash2, X, Check, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Show, DistributionStatus } from '../types';

const ARTWORK_OPTIONS = [
  'https://images.pexels.com/photos/3784221/pexels-photo-3784221.jpeg?auto=compress&cs=tinysrgb&w=400',
  'https://images.pexels.com/photos/7599590/pexels-photo-7599590.jpeg?auto=compress&cs=tinysrgb&w=400',
  'https://images.pexels.com/photos/5428836/pexels-photo-5428836.jpeg?auto=compress&cs=tinysrgb&w=400',
  'https://images.pexels.com/photos/4226215/pexels-photo-4226215.jpeg?auto=compress&cs=tinysrgb&w=400',
];

function statusConfig(status: DistributionStatus) {
  const map: Record<DistributionStatus, { bg: string; color: string; dot: string }> = {
    draft: { bg: 'rgba(200,214,229,0.08)', color: '#8899b0', dot: 'rgba(200,214,229,0.4)' },
    connected: { bg: 'rgba(0,212,255,0.08)', color: '#00d4ff', dot: '#00d4ff' },
    published: { bg: 'rgba(16,185,129,0.08)', color: '#10b981', dot: '#10b981' },
    suspended: { bg: 'rgba(239,68,68,0.08)', color: '#ef4444', dot: '#ef4444' },
  };
  return map[status];
}

interface ShowFormData {
  title: string;
  subtitle: string;
  summary: string;
  category: string;
  language: string;
  artwork_url: string;
}

const defaultForm: ShowFormData = { title: '', subtitle: '', summary: '', category: 'Education', language: 'en', artwork_url: '' };

const CATEGORIES = ['Education', 'Science', 'Technology', 'Health', 'Business', 'Arts', 'Society', 'Sports', 'News', 'True Crime'];

export default function Shows() {
  const { user } = useAuth();
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<Show | null>(null);
  const [form, setForm] = useState<ShowFormData>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  async function load() {
    if (!user) return;
    const { data } = await supabase.from('shows').select('*').eq('owner_id', user.id).order('created_at', { ascending: false });
    setShows(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, [user]);

  function openCreate() { setForm(defaultForm); setEditing(null); setError(''); setModal('create'); }
  function openEdit(show: Show) {
    setForm({ title: show.title, subtitle: show.subtitle, summary: show.summary, category: show.category, language: show.language, artwork_url: show.artwork_url ?? '' });
    setEditing(show); setError(''); setModal('edit'); setMenuOpen(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { setError('Show title is required.'); return; }
    setSaving(true); setError('');
    if (modal === 'create') {
      const { error: err } = await supabase.from('shows').insert({ owner_id: user!.id, title: form.title, subtitle: form.subtitle, summary: form.summary, category: form.category, language: form.language, artwork_url: form.artwork_url || null, distribution_status: 'draft' });
      if (err) { setError(err.message); setSaving(false); return; }
    } else if (editing) {
      const { error: err } = await supabase.from('shows').update({ title: form.title, subtitle: form.subtitle, summary: form.summary, category: form.category, language: form.language, artwork_url: form.artwork_url || null, updated_at: new Date().toISOString() }).eq('id', editing.id);
      if (err) { setError(err.message); setSaving(false); return; }
    }
    setSaving(false); setModal(null); load();
  }

  async function handleDelete(id: string) {
    await supabase.from('shows').delete().eq('id', id);
    setDeleteConfirm(null); setMenuOpen(null); load();
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Content Library</div>
          <h1 className="text-2xl font-bold text-chrome-100">Shows</h1>
          <p className="text-chrome-muted text-sm mt-1">Manage your podcast shows and distribution channels.</p>
        </div>
        <button className="btn-primary flex items-center gap-2 text-sm" onClick={openCreate}>
          <Plus className="w-4 h-4" />
          New Show
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"
            style={{ boxShadow: '0 0 16px rgba(0,212,255,0.3)' }} />
        </div>
      ) : shows.length === 0 ? (
        <div className="glass-card p-14 text-center relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(0,212,255,0.07) 0%, transparent 60%)' }} />
          <div className="relative z-10">
            <div className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)', boxShadow: '0 0 24px rgba(0,212,255,0.15)' }}>
              <Radio className="w-7 h-7 text-cyan-500" />
            </div>
            <h3 className="text-lg font-bold text-chrome-100 mb-2">No shows yet</h3>
            <p className="text-chrome-muted text-sm max-w-xs mx-auto mb-6">Create your first podcast show to start publishing and distributing to global directories.</p>
            <button className="btn-primary" onClick={openCreate}><Plus className="w-4 h-4 inline mr-2" />Create Show</button>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {shows.map(show => {
            const sc = statusConfig(show.distribution_status);
            return (
              <div key={show.id} className="glass-card-hover overflow-hidden group">
                {/* Artwork */}
                <div className="relative h-44 overflow-hidden" style={{ background: 'rgba(0,212,255,0.05)' }}>
                  {show.artwork_url ? (
                    <img src={show.artwork_url} alt={show.title} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Radio className="w-12 h-12" style={{ color: 'rgba(0,212,255,0.2)' }} />
                    </div>
                  )}
                  <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(9,11,16,0.85) 0%, transparent 60%)' }} />

                  {/* Status badge */}
                  <div className="absolute bottom-3 left-3">
                    <span className="badge capitalize text-xs"
                      style={{ background: sc.bg, border: `1px solid ${sc.dot}30`, color: sc.color }}>
                      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: sc.dot, boxShadow: `0 0 4px ${sc.dot}` }} />
                      {show.distribution_status}
                    </span>
                  </div>

                  {/* Menu */}
                  <div className="absolute top-3 right-3 z-10">
                    <button
                      className="w-8 h-8 rounded-lg flex items-center justify-center transition-smooth"
                      style={{ background: 'rgba(9,11,16,0.7)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.1)' }}
                      onClick={() => setMenuOpen(menuOpen === show.id ? null : show.id)}>
                      <MoreHorizontal className="w-4 h-4 text-chrome-200" />
                    </button>
                    {menuOpen === show.id && (
                      <div className="absolute top-10 right-0 min-w-[140px] z-20 rounded-xl p-1"
                        style={{ background: 'rgba(14,17,24,0.95)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 8px 32px rgba(0,0,0,0.7)', backdropFilter: 'blur(20px)' }}>
                        <button className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-chrome-200 rounded-lg hover:bg-white/5 transition-smooth"
                          onClick={() => openEdit(show)}>
                          <Edit2 className="w-3.5 h-3.5 text-cyan-500" /> Edit Show
                        </button>
                        <button className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-danger rounded-lg hover:bg-danger/5 transition-smooth"
                          onClick={() => { setDeleteConfirm(show.id); setMenuOpen(null); }}>
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="p-5">
                  <h3 className="font-bold text-chrome-100 text-base leading-tight">{show.title}</h3>
                  {show.subtitle && <p className="text-chrome-muted text-xs mt-0.5 truncate">{show.subtitle}</p>}
                  {show.summary && <p className="text-chrome-500 text-sm mt-2 line-clamp-2 leading-relaxed">{show.summary}</p>}
                  <div className="flex items-center gap-3 mt-4 text-xs text-chrome-muted">
                    <span className="flex items-center gap-1"><Mic className="w-3 h-3" /> {show.episode_count} eps</span>
                    <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> {show.language.toUpperCase()}</span>
                    {show.rss_url && (
                      <a href={show.rss_url} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-cyan-500 transition-smooth">
                        <Rss className="w-3 h-3" /> RSS
                      </a>
                    )}
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button className="btn-secondary flex-1 text-xs py-2" onClick={() => openEdit(show)}>Edit</button>
                    {show.website_url && (
                      <a href={show.website_url} target="_blank" rel="noreferrer" className="btn-ghost text-xs py-2 px-3 flex items-center gap-1">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Add card */}
          <button className="glass-card min-h-[280px] flex flex-col items-center justify-center gap-3 text-chrome-muted transition-all duration-200 hover:text-cyan-500 group"
            style={{ border: '1px dashed rgba(255,255,255,0.1)' }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(0,212,255,0.3)'; (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0,212,255,0.03)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)'; (e.currentTarget as HTMLButtonElement).style.background = ''; }}
            onClick={openCreate}>
            <div className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-200"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
              <Plus className="w-5 h-5" />
            </div>
            <span className="text-sm font-medium">Add a Show</span>
          </button>
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl"
            style={{ background: 'linear-gradient(145deg, #1a1f2e 0%, #111520 100%)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 60px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.07)' }}>
            <div className="absolute top-0 left-0 right-0 h-px rounded-t-2xl"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.5), transparent)' }} />
            <div className="flex items-center justify-between p-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div>
                <div className="text-xs font-semibold tracking-widest uppercase text-cyan-500 mb-0.5">
                  {modal === 'create' ? 'New Show' : 'Edit Show'}
                </div>
                <h2 className="text-lg font-bold text-chrome-100">
                  {modal === 'create' ? 'Create Podcast Show' : 'Update Show Details'}
                </h2>
              </div>
              <button className="btn-ghost p-1.5" onClick={() => setModal(null)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="label">Show Title *</label>
                <input className="input" placeholder="e.g. The World Class Classroom" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Subtitle</label>
                <input className="input" placeholder="A brief tagline for your show" value={form.subtitle} onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))} />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input min-h-[80px] resize-none" placeholder="Describe your show..." value={form.summary} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Category</label>
                  <select className="input" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                    {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Language</label>
                  <select className="input" value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}>
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="pt">Portuguese</option>
                    <option value="zh">Chinese</option>
                    <option value="ar">Arabic</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Artwork</label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {ARTWORK_OPTIONS.map(url => (
                    <button key={url} type="button"
                      className="relative rounded-xl overflow-hidden aspect-square transition-all duration-150"
                      style={{ border: `2px solid ${form.artwork_url === url ? '#00d4ff' : 'rgba(255,255,255,0.08)'}`, boxShadow: form.artwork_url === url ? '0 0 12px rgba(0,212,255,0.4)' : 'none' }}
                      onClick={() => setForm(f => ({ ...f, artwork_url: f.artwork_url === url ? '' : url }))}>
                      <img src={url} alt="" className="w-full h-full object-cover opacity-70 hover:opacity-100 transition-smooth" />
                      {form.artwork_url === url && (
                        <div className="absolute inset-0 flex items-center justify-center" style={{ background: 'rgba(0,212,255,0.25)' }}>
                          <Check className="w-5 h-5 text-cyan-300" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
                <input className="input" placeholder="Or paste a custom artwork URL..." value={form.artwork_url} onChange={e => setForm(f => ({ ...f, artwork_url: e.target.value }))} />
              </div>

              {error && (
                <div className="flex items-start gap-2 px-4 py-3 rounded-xl text-sm text-danger"
                  style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />{error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" className="btn-secondary flex-1" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn-primary flex-1" disabled={saving}>
                  {saving ? 'Saving...' : modal === 'create' ? 'Create Show' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
          <div className="rounded-2xl p-6 max-w-sm w-full"
            style={{ background: 'linear-gradient(145deg, #1a1f2e 0%, #111520 100%)', border: '1px solid rgba(239,68,68,0.2)', boxShadow: '0 20px 60px rgba(0,0,0,0.8)' }}>
            <div className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center"
              style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
              <Trash2 className="w-5 h-5 text-danger" />
            </div>
            <h3 className="text-lg font-bold text-chrome-100 text-center mb-2">Delete Show?</h3>
            <p className="text-chrome-muted text-sm text-center mb-6">This will permanently delete the show and all its episodes. This cannot be undone.</p>
            <div className="flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn-danger flex-1" onClick={() => handleDelete(deleteConfirm)}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {menuOpen && <div className="fixed inset-0 z-[5]" onClick={() => setMenuOpen(null)} />}
    </div>
  );
}
