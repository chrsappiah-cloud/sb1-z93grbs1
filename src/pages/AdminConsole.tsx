import { useEffect, useState } from 'react';
import {
  ShieldCheck, Users, Radio, BarChart2, AlertTriangle, CheckCircle,
  Clock, Activity, RefreshCw, Search, MoreHorizontal, Eye, Ban, Zap, Server
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { AuditLog } from '../types';

type AdminTab = 'overview' | 'users' | 'shows' | 'jobs' | 'audit';

interface PlatformUser {
  id: string;
  email: string;
  display_name: string;
  role: string;
  created_at: string;
}

function rolePill(role: string) {
  const map: Record<string, { bg: string; color: string }> = {
    creator: { bg: 'rgba(0,212,255,0.08)', color: '#00d4ff' },
    editor: { bg: 'rgba(245,158,11,0.08)', color: '#f59e0b' },
    admin: { bg: 'rgba(168,85,247,0.08)', color: '#a855f7' },
    superAdmin: { bg: 'rgba(239,68,68,0.08)', color: '#ef4444' },
  };
  return map[role] ?? { bg: 'rgba(200,214,229,0.06)', color: '#8899b0' };
}

export default function AdminConsole() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (tab === 'users') loadUsers();
    if (tab === 'audit') loadAuditLogs();
  }, [tab]);

  async function loadUsers() {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(50);
    setUsers(data ?? []);
    setLoading(false);
  }

  async function loadAuditLogs() {
    setLoading(true);
    const { data } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(50);
    setAuditLogs(data ?? []);
    setLoading(false);
  }

  const tabs: { id: AdminTab; label: string; icon: typeof ShieldCheck }[] = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'users', label: 'Users & Teams', icon: Users },
    { id: 'shows', label: 'Platform Shows', icon: Radio },
    { id: 'jobs', label: 'Publish Jobs', icon: Zap },
    { id: 'audit', label: 'Audit Logs', icon: ShieldCheck },
  ];

  const mockJobs = [
    { id: '1', title: 'Episode 34 — NeuroCanvas', status: 'completed', time: '2 min ago' },
    { id: '2', title: 'Episode 35 — Global AI', status: 'running', time: 'Just now' },
    { id: '3', title: 'Episode 36 — Research Lab', status: 'queued', time: 'In 4 hours' },
    { id: '4', title: 'Episode 30 — Classroom', status: 'failed', time: '1 hour ago' },
    { id: '5', title: 'Episode 29 — History', status: 'completed', time: '3 hours ago' },
  ];

  const jobStyle = (status: string) => {
    const map: Record<string, { color: string; glow: string; label: string }> = {
      completed: { color: '#10b981', glow: 'rgba(16,185,129,0.5)', label: 'Completed' },
      running: { color: '#00d4ff', glow: 'rgba(0,212,255,0.5)', label: 'Running' },
      queued: { color: '#f59e0b', glow: 'rgba(245,158,11,0.5)', label: 'Queued' },
      failed: { color: '#ef4444', glow: 'rgba(239,68,68,0.5)', label: 'Failed' },
    };
    return map[status] ?? { color: '#8899b0', glow: '', label: status };
  };

  const filteredUsers = users.filter(u =>
    !search || u.display_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      {/* Sidebar */}
      <div className="w-56 flex-shrink-0 flex flex-col p-3 overflow-y-auto"
        style={{ background: 'rgba(9,11,16,0.8)', borderRight: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex items-center gap-2 px-3 py-3 mb-2">
          <ShieldCheck className="w-5 h-5 text-cyan-500" style={{ filter: 'drop-shadow(0 0 6px rgba(0,212,255,0.6))' }} />
          <span className="font-bold text-chrome-100 text-sm">Admin Console</span>
        </div>
        <div className="mb-3 h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-item ${tab === id ? 'nav-item-active' : ''}`} onClick={() => setTab(id)}>
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </button>
        ))}
        {profile?.role !== 'admin' && profile?.role !== 'superAdmin' && (
          <div className="mt-auto mx-1 p-3 rounded-xl"
            style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-3.5 h-3.5 text-warning" />
              <span className="text-xs font-semibold text-warning">Limited Access</span>
            </div>
            <p className="text-xs text-chrome-muted">Admin role required.</p>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">

        {tab === 'overview' && (
          <div className="max-w-5xl space-y-6">
            <div>
              <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Operations</div>
              <h1 className="text-2xl font-bold text-chrome-100">Platform Overview</h1>
              <p className="text-chrome-muted text-sm mt-1">Monitor platform health, distribution, and operations.</p>
            </div>

            {/* Health indicators */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'API Uptime', value: '99.97%', ok: true, icon: CheckCircle, color: '#10b981' },
                { label: 'CDN Latency', value: '34ms', ok: true, icon: Zap, color: '#00d4ff' },
                { label: 'Queue Depth', value: '3 jobs', ok: false, icon: Clock, color: '#f59e0b' },
                { label: 'Active Users', value: '124', ok: true, icon: Users, color: '#a855f7' },
              ].map(({ label, value, ok, icon: Icon, color }) => (
                <div key={label} className="stat-card">
                  <div className="absolute -top-6 -right-6 w-16 h-16 rounded-full pointer-events-none opacity-20"
                    style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)` }} />
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl font-bold text-chrome-100">{value}</div>
                    <div className="text-xs text-chrome-muted">{label}</div>
                  </div>
                  <div className="absolute top-4 right-4 flex items-center gap-1 text-xs"
                    style={{ color: ok ? '#10b981' : '#f59e0b' }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: ok ? '#10b981' : '#f59e0b', boxShadow: `0 0 6px ${ok ? 'rgba(16,185,129,0.6)' : 'rgba(245,158,11,0.6)'}` }} />
                    {ok ? 'Healthy' : 'Warning'}
                  </div>
                </div>
              ))}
            </div>

            {/* Activity feed */}
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-semibold text-chrome-100 flex items-center gap-2">
                  <Server className="w-4 h-4 text-cyan-500" />
                  Recent Platform Activity
                </h2>
                <button className="btn-ghost text-xs flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>
              <div className="space-y-2">
                {[
                  { msg: 'New show created: "The Research Roundtable"', time: '2m ago', type: 'info' },
                  { msg: 'Episode published: "AI in Global Education — S2E14"', time: '18m ago', type: 'success' },
                  { msg: 'Transcript generation failed for Episode #4f2a', time: '34m ago', type: 'error' },
                  { msg: 'Distribution connected to Spotify for "NeuroCanvas Stories"', time: '1h ago', type: 'success' },
                  { msg: 'User role updated: creator → editor', time: '3h ago', type: 'info' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-xl"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                    <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0"
                      style={{
                        background: item.type === 'success' ? '#10b981' : item.type === 'error' ? '#ef4444' : '#00d4ff',
                        boxShadow: `0 0 6px ${item.type === 'success' ? 'rgba(16,185,129,0.6)' : item.type === 'error' ? 'rgba(239,68,68,0.6)' : 'rgba(0,212,255,0.6)'}`,
                      }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-chrome-200">{item.msg}</p>
                      <p className="text-xs text-chrome-500 mt-0.5">{item.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Distribution health */}
            <div className="glass-card p-6">
              <h2 className="font-semibold text-chrome-100 mb-4">Distribution Health</h2>
              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  { platform: 'Spotify', connected: 12, ok: true },
                  { platform: 'Apple Podcasts', connected: 10, ok: true },
                  { platform: 'Google Podcasts', connected: 8, ok: false },
                ].map(p => (
                  <div key={p.platform} className="p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-medium text-chrome-200 text-sm">{p.platform}</span>
                      <span className="badge text-xs"
                        style={{ background: p.ok ? 'rgba(16,185,129,0.08)' : 'rgba(245,158,11,0.08)', border: `1px solid ${p.ok ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)'}`, color: p.ok ? '#10b981' : '#f59e0b' }}>
                        {p.ok ? 'Operational' : 'Degraded'}
                      </span>
                    </div>
                    <div className="text-2xl font-bold text-chrome-100">{p.connected}</div>
                    <div className="text-xs text-chrome-muted">connected shows</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="max-w-5xl space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-chrome-100">Users & Teams</h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-3 w-4 h-4 text-chrome-muted" />
                <input className="input pl-9" placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="glass-card overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <th className="text-left text-xs font-semibold text-chrome-muted px-5 py-4 tracking-widest uppercase">User</th>
                      <th className="text-left text-xs font-semibold text-chrome-muted px-4 py-4 tracking-widest uppercase hidden sm:table-cell">Role</th>
                      <th className="text-left text-xs font-semibold text-chrome-muted px-4 py-4 tracking-widest uppercase hidden md:table-cell">Joined</th>
                      <th className="text-right text-xs font-semibold text-chrome-muted px-5 py-4 tracking-widest uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr><td colSpan={4} className="text-center py-8 text-chrome-muted text-sm">No users found.</td></tr>
                    ) : filteredUsers.map(u => {
                      const rp = rolePill(u.role);
                      return (
                        <tr key={u.id} className="transition-smooth" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = 'rgba(255,255,255,0.02)'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = ''; }}>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-graphite-200"
                                style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' }}>
                                {u.display_name?.slice(0, 2).toUpperCase() || '?'}
                              </div>
                              <div>
                                <div className="text-sm font-medium text-chrome-200">{u.display_name || 'Unnamed'}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 hidden sm:table-cell">
                            <span className="badge text-xs capitalize"
                              style={{ background: rp.bg, border: `1px solid ${rp.color}30`, color: rp.color }}>
                              {u.role}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-sm text-chrome-muted hidden md:table-cell">
                            {new Date(u.created_at).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <button className="btn-ghost p-1.5"><MoreHorizontal className="w-4 h-4" /></button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'shows' && (
          <div className="max-w-5xl space-y-5">
            <h1 className="text-2xl font-bold text-chrome-100">Platform Shows</h1>
            <p className="text-chrome-muted text-sm">Moderation, approvals, featured placement, and compliance reviews.</p>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { label: 'Total Shows', value: '48', icon: Radio, color: '#00d4ff' },
                { label: 'Under Review', value: '3', icon: Eye, color: '#f59e0b' },
                { label: 'Suspended', value: '1', icon: Ban, color: '#ef4444' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="stat-card">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl font-bold text-chrome-100">{value}</div>
                    <div className="text-xs text-chrome-muted">{label}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="glass-card p-6 text-center">
              <p className="text-chrome-muted text-sm">Show moderation tools are available to admin and super admin roles.</p>
            </div>
          </div>
        )}

        {tab === 'jobs' && (
          <div className="max-w-3xl space-y-5">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-chrome-100">Publish Jobs</h1>
              <button className="btn-ghost flex items-center gap-2 text-sm"><RefreshCw className="w-4 h-4" /> Refresh</button>
            </div>
            <div className="glass-card overflow-hidden">
              {mockJobs.map(job => {
                const js = jobStyle(job.status);
                return (
                  <div key={job.id} className="flex items-center gap-4 px-5 py-4 transition-smooth"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(255,255,255,0.02)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = ''; }}>
                    <div className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ background: js.color, boxShadow: `0 0 6px ${js.glow}`, animation: job.status === 'running' ? 'glowPulse 1.5s ease-in-out infinite' : 'none' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-chrome-200">{job.title}</div>
                      <div className="text-xs text-chrome-500 mt-0.5">{job.time}</div>
                    </div>
                    <span className="badge text-xs"
                      style={{ background: `${js.color}10`, border: `1px solid ${js.color}25`, color: js.color }}>
                      {js.label}
                    </span>
                    {job.status === 'failed' && (
                      <button className="btn-danger text-xs py-1.5 px-3">Retry</button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="max-w-4xl space-y-5">
            <h1 className="text-2xl font-bold text-chrome-100">Audit Logs</h1>
            <p className="text-chrome-muted text-sm">Immutable record of all key platform actions.</p>
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="glass-card p-10 text-center">
                <ShieldCheck className="w-10 h-10 text-chrome-muted mx-auto mb-3" />
                <p className="text-chrome-muted text-sm">No audit log entries yet.</p>
              </div>
            ) : (
              <div className="glass-card overflow-hidden">
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <th className="text-left text-xs font-semibold text-chrome-muted px-5 py-4 tracking-widest uppercase">Action</th>
                      <th className="text-left text-xs font-semibold text-chrome-muted px-4 py-4 tracking-widest uppercase">Entity</th>
                      <th className="text-left text-xs font-semibold text-chrome-muted px-4 py-4 tracking-widest uppercase hidden md:table-cell">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map(log => (
                      <tr key={log.id} className="transition-smooth" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = 'rgba(255,255,255,0.02)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = ''; }}>
                        <td className="px-5 py-3.5 text-sm font-medium text-chrome-200">{log.action}</td>
                        <td className="px-4 py-3.5">
                          <span className="badge text-xs"
                            style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.12)', color: '#00d4ff' }}>
                            {log.entity_type}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-chrome-muted hidden md:table-cell">
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
