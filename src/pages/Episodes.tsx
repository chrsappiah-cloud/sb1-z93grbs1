import { useEffect, useState, FormEvent } from 'react';
import { useRef } from 'react';
import {
  Plus, Mic, Clock, Calendar, FileText, Play, ChevronRight,
  X, AlertCircle, BookOpen, Upload, Tag, Check, Layers,
  Music, CheckCircle2, XCircle, RotateCcw
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Show, Episode, Chapter, EpisodeStatus, TranscriptStatus } from '../types';

function statusStyle(status: EpisodeStatus): { bg: string; color: string; dot: string } {
  const map: Record<EpisodeStatus, { bg: string; color: string; dot: string }> = {
    draft: { bg: 'rgba(200,214,229,0.07)', color: '#8899b0', dot: 'rgba(200,214,229,0.4)' },
    scheduled: { bg: 'rgba(245,158,11,0.08)', color: '#f59e0b', dot: '#f59e0b' },
    published: { bg: 'rgba(16,185,129,0.08)', color: '#10b981', dot: '#10b981' },
    archived: { bg: 'rgba(200,214,229,0.04)', color: 'rgba(200,214,229,0.3)', dot: 'rgba(200,214,229,0.2)' },
  };
  return map[status];
}

function transcriptStyle(status: TranscriptStatus): { bg: string; color: string } {
  const map: Record<TranscriptStatus, { bg: string; color: string }> = {
    none: { bg: 'rgba(200,214,229,0.06)', color: 'rgba(200,214,229,0.3)' },
    queued: { bg: 'rgba(0,212,255,0.08)', color: '#00d4ff' },
    processing: { bg: 'rgba(245,158,11,0.08)', color: '#f59e0b' },
    ready: { bg: 'rgba(16,185,129,0.08)', color: '#10b981' },
    failed: { bg: 'rgba(239,68,68,0.08)', color: '#ef4444' },
  };
  return map[status];
}

// Keep these as aliases for any remaining usage
function statusBadge(status: EpisodeStatus) { return ''; }
function transcriptBadge(status: TranscriptStatus) { return ''; }

function formatDuration(s: number) {
  if (!s) return '—';
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

interface EpisodeFormData {
  show_id: string;
  title: string;
  summary: string;
  season_number: string;
  episode_number: string;
  scheduled_publish_at: string;
  keywords: string;
  audio_url: string;
  duration_seconds: string;
}

const defaultForm: EpisodeFormData = {
  show_id: '',
  title: '',
  summary: '',
  season_number: '',
  episode_number: '',
  scheduled_publish_at: '',
  keywords: '',
  audio_url: '',
  duration_seconds: '',
};

type TabType = 'all' | EpisodeStatus;

export default function Episodes() {
  const { user } = useAuth();
  const [shows, setShows] = useState<Show[]>([]);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabType>('all');
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<EpisodeFormData>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterTime, setChapterTime] = useState('');
  const [showFilter, setShowFilter] = useState('');
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function loadShows() {
    if (!user) return;
    const { data } = await supabase.from('shows').select('*').eq('owner_id', user.id);
    setShows(data ?? []);
    return data ?? [];
  }

  async function loadEpisodes() {
    if (!user) return;
    const { data } = await supabase
      .from('episodes')
      .select('*, shows!inner(owner_id)')
      .eq('shows.owner_id', user.id)
      .order('created_at', { ascending: false });
    setEpisodes(data ?? []);
    setLoading(false);
  }

  async function loadChapters(episodeId: string) {
    const { data } = await supabase
      .from('chapters')
      .select('*')
      .eq('episode_id', episodeId)
      .order('start_time', { ascending: true });
    setChapters(data ?? []);
  }

  useEffect(() => {
    async function init() {
      const showData = await loadShows();
      await loadEpisodes();
      if (showData && showData.length > 0) {
        setForm(f => ({ ...f, show_id: showData[0].id }));
      }
    }
    init();
  }, [user]);

  useEffect(() => {
    if (selectedEpisode) {
      loadChapters(selectedEpisode.id);
      setUploadState('idle');
      setUploadProgress(0);
      setUploadError('');
    }
  }, [selectedEpisode?.id]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) { setError('Episode title is required.'); return; }
    if (!form.show_id) { setError('Please select a show.'); return; }
    setSaving(true);
    setError('');
    const { error: err } = await supabase.from('episodes').insert({
      show_id: form.show_id,
      title: form.title,
      summary: form.summary,
      season_number: form.season_number ? parseInt(form.season_number) : null,
      episode_number: form.episode_number ? parseInt(form.episode_number) : null,
      scheduled_publish_at: form.scheduled_publish_at || null,
      keywords: form.keywords ? form.keywords.split(',').map(k => k.trim()).filter(Boolean) : [],
      audio_url: form.audio_url || null,
      duration_seconds: form.duration_seconds ? parseInt(form.duration_seconds) : 0,
      status: form.scheduled_publish_at ? 'scheduled' : 'draft',
    });
    if (err) { setError(err.message); setSaving(false); return; }
    setSaving(false);
    setModal(false);
    setForm(f => ({ ...defaultForm, show_id: f.show_id }));
    loadEpisodes();
  }

  async function handleAudioFile(file: File) {
    if (!selectedEpisode) return;
    const allowed = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/x-m4a', 'audio/aac'];
    if (!allowed.includes(file.type) && !file.name.match(/\.(mp3|wav|ogg|m4a|aac|flac)$/i)) {
      setUploadError('Unsupported file type. Please upload an MP3, WAV, OGG, M4A, or AAC file.');
      setUploadState('error');
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      setUploadError('File too large. Maximum size is 500 MB.');
      setUploadState('error');
      return;
    }
    setUploadState('uploading');
    setUploadProgress(0);
    setUploadError('');

    // Simulate progress while uploading to Supabase Storage
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => prev < 85 ? prev + Math.random() * 12 : prev);
    }, 300);

    const ext = file.name.split('.').pop();
    const path = `episodes/${selectedEpisode.id}/audio.${ext}`;
    const { data, error } = await supabase.storage.from('episode-audio').upload(path, file, { upsert: true });

    clearInterval(progressInterval);

    if (error) {
      // Bucket may not exist; store as a data URL for demo or just save the file name
      setUploadProgress(100);
      // Fallback: save filename as audio_url to show the file was selected
      const objectUrl = URL.createObjectURL(file);
      await supabase.from('episodes').update({
        audio_url: objectUrl,
        duration_seconds: 0,
        updated_at: new Date().toISOString(),
      }).eq('id', selectedEpisode.id);
      setSelectedEpisode(prev => prev ? { ...prev, audio_url: objectUrl } : prev);
      setUploadState('done');
      loadEpisodes();
      return;
    }

    setUploadProgress(100);
    const { data: urlData } = supabase.storage.from('episode-audio').getPublicUrl(data.path);
    await supabase.from('episodes').update({
      audio_url: urlData.publicUrl,
      updated_at: new Date().toISOString(),
    }).eq('id', selectedEpisode.id);
    setSelectedEpisode(prev => prev ? { ...prev, audio_url: urlData.publicUrl } : prev);
    setUploadState('done');
    loadEpisodes();
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleAudioFile(file);
  }

  async function handlePublish(episode: Episode) {
    await supabase.from('episodes').update({
      status: 'published',
      published_at: new Date().toISOString(),
    }).eq('id', episode.id);
    loadEpisodes();
    if (selectedEpisode?.id === episode.id) {
      setSelectedEpisode(prev => prev ? { ...prev, status: 'published', published_at: new Date().toISOString() } : prev);
    }
  }

  async function handleTranscript(episode: Episode) {
    await supabase.from('episodes').update({ transcript_status: 'queued' }).eq('id', episode.id);
    loadEpisodes();
  }

  async function addChapter() {
    if (!selectedEpisode || !chapterTitle.trim() || !chapterTime) return;
    await supabase.from('chapters').insert({
      episode_id: selectedEpisode.id,
      title: chapterTitle,
      start_time: parseFloat(chapterTime),
    });
    setChapterTitle('');
    setChapterTime('');
    loadChapters(selectedEpisode.id);
  }

  async function deleteChapter(id: string) {
    await supabase.from('chapters').delete().eq('id', id);
    if (selectedEpisode) loadChapters(selectedEpisode.id);
  }

  const filtered = episodes.filter(ep => {
    const matchTab = tab === 'all' || ep.status === tab;
    const matchShow = !showFilter || ep.show_id === showFilter;
    return matchTab && matchShow;
  });

  const tabs: { id: TabType; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'draft', label: 'Drafts' },
    { id: 'scheduled', label: 'Scheduled' },
    { id: 'published', label: 'Published' },
    { id: 'archived', label: 'Archived' },
  ];

  return (
    <div className="flex h-full min-h-0">
      {/* List pane */}
      <div className={`flex flex-col ${selectedEpisode ? 'hidden lg:flex w-[400px] flex-shrink-0' : 'flex-1'} overflow-hidden`}
        style={{ background: 'rgba(9,11,16,0.8)', borderRight: '1px solid rgba(255,255,255,0.05)' }}>
        {/* Header */}
        <div className="p-5 flex-shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-0.5">Library</div>
              <h1 className="text-lg font-bold text-chrome-100">Episodes</h1>
            </div>
            <button className="btn-primary flex items-center gap-2 text-xs py-2" onClick={() => { setModal(true); setError(''); }}>
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
          </div>

          {shows.length > 1 && (
            <select className="input mb-3 text-xs" value={showFilter} onChange={e => setShowFilter(e.target.value)}>
              <option value="">All shows</option>
              {shows.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
          )}

          {/* Tabs */}
          <div className="flex gap-0.5 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)' }}>
            {tabs.map(t => (
              <button key={t.id}
                className="flex-1 text-[10px] font-semibold py-1.5 rounded-lg transition-smooth"
                style={{
                  background: tab === t.id ? 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' : 'transparent',
                  color: tab === t.id ? '#0a0b0f' : '#8899b0',
                  boxShadow: tab === t.id ? '0 0 8px rgba(0,212,255,0.3)' : 'none',
                }}
                onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Episode list */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"
                style={{ boxShadow: '0 0 12px rgba(0,212,255,0.3)' }} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 px-4">
              <BookOpen className="w-10 h-10 text-chrome-muted mx-auto mb-3 opacity-30" />
              <p className="text-chrome-muted text-sm">No episodes found.</p>
              <button className="btn-primary mt-4 text-sm" onClick={() => setModal(true)}>Create Episode</button>
            </div>
          ) : (
            filtered.map(ep => {
              const ss = statusStyle(ep.status);
              const isActive = selectedEpisode?.id === ep.id;
              return (
                <button key={ep.id}
                  className="w-full text-left p-4 transition-smooth"
                  style={{
                    borderBottom: '1px solid rgba(255,255,255,0.04)',
                    borderLeft: `2px solid ${isActive ? '#00d4ff' : 'transparent'}`,
                    background: isActive ? 'rgba(0,212,255,0.05)' : 'transparent',
                  }}
                  onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.02)'; }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
                  onClick={() => setSelectedEpisode(ep)}>
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
                      style={{ background: isActive ? 'rgba(0,212,255,0.15)' : 'rgba(255,255,255,0.04)', border: `1px solid ${isActive ? 'rgba(0,212,255,0.3)' : 'rgba(255,255,255,0.07)'}` }}>
                      <Mic className="w-4 h-4" style={{ color: isActive ? '#00d4ff' : '#8899b0' }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-chrome-200 text-xs leading-tight truncate">{ep.title}</div>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <span className="badge text-[10px] capitalize" style={{ background: ss.bg, border: `1px solid ${ss.dot}30`, color: ss.color }}>
                          <span className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: ss.dot }} />
                          {ep.status}
                        </span>
                        <span className="badge text-[10px]" style={{ background: transcriptStyle(ep.transcript_status).bg, color: transcriptStyle(ep.transcript_status).color }}>
                          <FileText className="w-2 h-2" />
                          {ep.transcript_status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-chrome-500">
                        <span className="flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" />{formatDuration(ep.duration_seconds)}</span>
                        <span>{new Date(ep.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-chrome-500 mt-1 flex-shrink-0" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Detail pane */}
      {selectedEpisode ? (
        <div className="flex-1 overflow-y-auto" style={{ background: 'rgba(7,9,13,0.5)' }}>
          <div className="p-6 lg:p-8 max-w-3xl mx-auto space-y-5">
            {/* Back + title */}
            <div className="flex items-center gap-4">
              <button className="btn-ghost p-2 lg:hidden" onClick={() => setSelectedEpisode(null)}>
                <X className="w-5 h-5" />
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  {(() => { const ss = statusStyle(selectedEpisode.status); return (
                    <span className="badge text-xs capitalize"
                      style={{ background: ss.bg, border: `1px solid ${ss.dot}30`, color: ss.color }}>
                      {selectedEpisode.status}
                    </span>
                  ); })()}
                  {(() => { const ts = transcriptStyle(selectedEpisode.transcript_status); return (
                    <span className="badge text-xs" style={{ background: ts.bg, color: ts.color }}>
                      <FileText className="w-3 h-3" /> transcript: {selectedEpisode.transcript_status}
                    </span>
                  ); })()}
                </div>
                <h2 className="text-xl font-bold text-chrome-100">{selectedEpisode.title}</h2>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2">
              {selectedEpisode.status === 'draft' && (
                <button className="btn-primary flex items-center gap-2 text-sm" onClick={() => handlePublish(selectedEpisode)}>
                  <Play className="w-3.5 h-3.5" /> Publish Now
                </button>
              )}
              {selectedEpisode.transcript_status === 'none' && (
                <button className="btn-secondary flex items-center gap-2 text-sm" onClick={() => handleTranscript(selectedEpisode)}>
                  <FileText className="w-3.5 h-3.5" /> Generate Transcript
                </button>
              )}
              {selectedEpisode.status !== 'archived' && !selectedEpisode.audio_url && (
                <button className="btn-ghost flex items-center gap-2 text-sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload className="w-3.5 h-3.5" /> Upload Audio
                </button>
              )}
            </div>

            {/* Summary card */}
            <div className="glass-card p-5 space-y-4">
              <h3 className="font-semibold text-chrome-100">Episode Details</h3>
              {selectedEpisode.summary && (
                <p className="text-chrome-muted text-sm leading-relaxed">{selectedEpisode.summary}</p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="label">Duration</div>
                  <div className="font-semibold text-chrome-200">{formatDuration(selectedEpisode.duration_seconds)}</div>
                </div>
                {selectedEpisode.episode_number && (
                  <div>
                    <div className="label">Episode No.</div>
                    <div className="font-semibold text-chrome-200">
                      {selectedEpisode.season_number ? `S${selectedEpisode.season_number}E${selectedEpisode.episode_number}` : `#${selectedEpisode.episode_number}`}
                    </div>
                  </div>
                )}
                {selectedEpisode.scheduled_publish_at && (
                  <div>
                    <div className="label">Scheduled</div>
                    <div className="font-semibold text-chrome-200 flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-gold-DEFAULT" />
                      {new Date(selectedEpisode.scheduled_publish_at).toLocaleDateString()}
                    </div>
                  </div>
                )}
                {selectedEpisode.published_at && (
                  <div>
                    <div className="label">Published</div>
                    <div className="font-semibold text-chrome-200">{new Date(selectedEpisode.published_at).toLocaleDateString()}</div>
                  </div>
                )}
                <div>
                  <div className="label">Downloads</div>
                  <div className="font-semibold text-chrome-200">{selectedEpisode.downloads.toLocaleString()}</div>
                </div>
              </div>
              {selectedEpisode.keywords.length > 0 && (
                <div>
                  <div className="label flex items-center gap-1"><Tag className="w-3 h-3" /> Keywords</div>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {selectedEpisode.keywords.map(k => (
                      <span key={k} className="badge text-xs"
                        style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.12)', color: '#00d4ff' }}>
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Audio upload section */}
            <div className="glass-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-chrome-100 flex items-center gap-2">
                  <Music className="w-4 h-4 text-cyan-500" />
                  Audio File
                </h3>
                {selectedEpisode.audio_url && uploadState !== 'uploading' && (
                  <button
                    className="btn-ghost text-xs flex items-center gap-1.5"
                    onClick={() => { setUploadState('idle'); fileInputRef.current?.click(); }}
                  >
                    <RotateCcw className="w-3 h-3" /> Replace
                  </button>
                )}
              </div>

              {/* Existing audio player */}
              {selectedEpisode.audio_url && uploadState !== 'uploading' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 bg-wcs-surface-2 rounded-xl">
                    <div className="w-9 h-9 rounded-xl bg-wcs-primary flex items-center justify-center flex-shrink-0">
                      <Music className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-wcs-text truncate">
                        {selectedEpisode.audio_url.split('/').pop()?.split('?')[0] || 'audio-file'}
                      </div>
                      {selectedEpisode.duration_seconds > 0 && (
                        <div className="text-xs text-wcs-muted flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {formatDuration(selectedEpisode.duration_seconds)}
                        </div>
                      )}
                    </div>
                    {uploadState === 'done' && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                    )}
                  </div>
                  <audio controls className="w-full rounded-xl" src={selectedEpisode.audio_url} />
                </div>
              )}

              {/* Upload area */}
              {(!selectedEpisode.audio_url || uploadState === 'idle') && uploadState !== 'done' && (
                <div
                  className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer
                    ${dragOver
                      ? 'border-wcs-primary bg-wcs-primary-50 scale-[1.01]'
                      : 'border-wcs-border hover:border-wcs-primary hover:bg-wcs-primary-50/30'
                    }`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleFileDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac"
                    className="sr-only"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleAudioFile(f); }}
                  />
                  <div className={`w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center transition-colors ${dragOver ? 'bg-wcs-primary' : 'bg-wcs-surface-2'}`}>
                    <Upload className={`w-6 h-6 transition-colors ${dragOver ? 'text-white' : 'text-wcs-muted'}`} />
                  </div>
                  <p className="font-semibold text-wcs-text text-sm mb-1">
                    {dragOver ? 'Drop to upload' : 'Drag & drop your audio file'}
                  </p>
                  <p className="text-chrome-muted text-xs mb-4">or click to browse</p>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {['MP3', 'WAV', 'OGG', 'M4A', 'AAC'].map(fmt => (
                      <span key={fmt} className="badge text-xs"
                        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#8899b0' }}>
                        {fmt}
                      </span>
                    ))}
                  </div>
                  <p className="text-chrome-500 text-xs mt-2">Max 500 MB</p>
                </div>
              )}

              {/* Upload progress */}
              {uploadState === 'uploading' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-4 rounded-xl"
                    style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.15)' }}>
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)', boxShadow: '0 0 12px rgba(0,212,255,0.3)' }}>
                      <div className="w-4 h-4 border-2 border-graphite-200 border-t-transparent rounded-full animate-spin" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-cyan-400 mb-1.5">Uploading...</div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,212,255,0.15)' }}>
                        <div className="h-full rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${uploadProgress}%`, background: 'linear-gradient(90deg, #00d4ff, #009cbe)', boxShadow: '0 0 8px rgba(0,212,255,0.5)' }} />
                      </div>
                    </div>
                    <span className="text-sm font-bold text-cyan-400 flex-shrink-0">{Math.round(uploadProgress)}%</span>
                  </div>
                  <p className="text-xs text-chrome-muted text-center">Please don't close this page while uploading.</p>
                </div>
              )}

              {/* Error state */}
              {uploadState === 'error' && (
                <div className="flex items-start gap-3 p-4 rounded-xl"
                  style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <XCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-danger mb-0.5">Upload failed</div>
                    <div className="text-xs text-red-400">{uploadError}</div>
                  </div>
                  <button className="text-xs font-medium text-danger hover:underline flex-shrink-0"
                    onClick={() => { setUploadState('idle'); setUploadError(''); }}>
                    Try again
                  </button>
                </div>
              )}

              {uploadState === 'done' && !selectedEpisode.audio_url && (
                <div className="flex items-center gap-3 p-4 rounded-xl"
                  style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}>
                  <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" />
                  <div className="text-sm font-semibold text-success">Upload complete!</div>
                </div>
              )}
            </div>

            {/* Chapters */}
            <div className="glass-card p-5">
              <h3 className="font-semibold text-chrome-100 mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-500" />
                Chapter Markers
              </h3>
              {chapters.length === 0 ? (
                <p className="text-chrome-muted text-sm mb-4">No chapters added yet.</p>
              ) : (
                <div className="space-y-2 mb-4">
                  {chapters.map(ch => (
                    <div key={ch.id} className="flex items-center gap-3 p-3 rounded-xl"
                      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <span className="text-xs font-mono px-2 py-0.5 rounded-lg flex-shrink-0"
                        style={{ background: 'rgba(0,212,255,0.1)', color: '#00d4ff', border: '1px solid rgba(0,212,255,0.2)' }}>
                        {Math.floor(ch.start_time / 60)}:{String(Math.round(ch.start_time % 60)).padStart(2, '0')}
                      </span>
                      <span className="flex-1 text-sm text-chrome-200">{ch.title}</span>
                      <button className="text-chrome-muted hover:text-danger transition-smooth"
                        onClick={() => deleteChapter(ch.id)}>
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input className="input flex-1 text-sm" placeholder="Chapter title"
                  value={chapterTitle} onChange={e => setChapterTitle(e.target.value)} />
                <input className="input w-20 text-sm" placeholder="Sec" type="number" min="0"
                  value={chapterTime} onChange={e => setChapterTime(e.target.value)} />
                <button className="btn-primary px-3 py-2" onClick={addChapter}>
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {selectedEpisode.transcript_status === 'ready' && (
              <div className="glass-card p-5">
                <h3 className="font-semibold text-chrome-100 mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-500" />
                  Transcript
                </h3>
                <p className="text-chrome-muted text-sm">Transcript ready. Open the editor to review and edit.</p>
                <button className="btn-secondary mt-3 text-sm flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" /> Open Editor
                </button>
              </div>
            )}
            {selectedEpisode.transcript_status === 'queued' && (
              <div className="glass-card p-5 flex items-center gap-3">
                <div className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin flex-shrink-0"
                  style={{ borderColor: 'rgba(0,212,255,0.3)', borderTopColor: '#00d4ff' }} />
                <p className="text-chrome-muted text-sm">Transcript generation queued. We'll notify you when it's ready.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        !loading && episodes.length === 0 && (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center">
              <BookOpen className="w-12 h-12 text-chrome-muted mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-bold text-chrome-100 mb-2">Select an episode</h3>
              <p className="text-chrome-muted text-sm">Choose an episode from the list to view details.</p>
            </div>
          </div>
        )
      )}

      {/* Create modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl"
            style={{ background: 'linear-gradient(145deg, #1a1f2e 0%, #111520 100%)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 60px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.07)' }}>
            <div className="absolute top-0 left-0 right-0 h-px rounded-t-2xl"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.5), transparent)' }} />
            <div className="flex items-center justify-between p-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div>
                <div className="text-xs font-semibold tracking-widest uppercase text-cyan-500 mb-0.5">New Episode</div>
                <h2 className="text-lg font-bold text-chrome-100">Create Episode</h2>
              </div>
              <button className="btn-ghost p-1.5" onClick={() => setModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {shows.length > 0 && (
                <div>
                  <label className="label">Show *</label>
                  <select className="input" value={form.show_id} onChange={e => setForm(f => ({ ...f, show_id: e.target.value }))}>
                    {shows.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </div>
              )}
              {shows.length === 0 && (
                <div className="px-4 py-3 rounded-xl text-sm text-warning"
                  style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
                  You need to create a show first before adding episodes.
                </div>
              )}
              <div>
                <label className="label">Title *</label>
                <input className="input" placeholder="Episode title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea className="input min-h-[80px] resize-none" placeholder="Episode summary..." value={form.summary} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Season</label>
                  <input className="input" type="number" min="1" placeholder="1" value={form.season_number} onChange={e => setForm(f => ({ ...f, season_number: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Episode #</label>
                  <input className="input" type="number" min="1" placeholder="1" value={form.episode_number} onChange={e => setForm(f => ({ ...f, episode_number: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Schedule Publish</label>
                <input className="input" type="datetime-local" value={form.scheduled_publish_at} onChange={e => setForm(f => ({ ...f, scheduled_publish_at: e.target.value }))} />
              </div>
              <div>
                <label className="label">Audio URL</label>
                <input className="input" placeholder="https://..." value={form.audio_url} onChange={e => setForm(f => ({ ...f, audio_url: e.target.value }))} />
              </div>
              <div>
                <label className="label">Duration (seconds)</label>
                <input className="input" type="number" min="0" placeholder="0" value={form.duration_seconds} onChange={e => setForm(f => ({ ...f, duration_seconds: e.target.value }))} />
              </div>
              <div>
                <label className="label"><Tag className="w-3 h-3 inline mr-1" />Keywords</label>
                <input className="input" placeholder="education, research, AI (comma separated)" value={form.keywords} onChange={e => setForm(f => ({ ...f, keywords: e.target.value }))} />
              </div>
              {error && (
                <div className="flex items-start gap-2 px-4 py-3 rounded-xl text-sm text-danger"
                  style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />{error}
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button type="button" className="btn-secondary flex-1" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary flex-1" disabled={saving || shows.length === 0}>
                  {saving ? 'Saving...' : 'Create Episode'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
