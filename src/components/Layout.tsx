import { ReactNode, useState } from 'react';
import {
  Mic, LayoutDashboard, Radio, BookOpen, BarChart2,
  ShieldCheck, Globe, Bell, Settings, LogOut, Menu, X, ChevronRight,
  Zap, Link2, Megaphone, CreditCard, Banknote, Puzzle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

type Page = 'dashboard' | 'shows' | 'episodes' | 'analytics' | 'admin' | 'website' | 'affiliate' | 'marketing' | 'ai-studio' | 'billing' | 'financials' | 'integrations';

interface LayoutProps {
  children: ReactNode;
  currentPage: Page;
  onNavigate: (page: Page) => void;
}

const navItems: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Studio Home', icon: LayoutDashboard },
  { id: 'shows', label: 'Shows', icon: Radio },
  { id: 'episodes', label: 'Episodes', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', icon: BarChart2 },
  { id: 'website', label: 'Show Website', icon: Globe },
  { id: 'admin', label: 'Admin Console', icon: ShieldCheck },
];

const growthItems: { id: Page; label: string; icon: typeof LayoutDashboard; color?: string }[] = [
  { id: 'affiliate', label: 'Affiliate Center', icon: Link2, color: '#f59e0b' },
  { id: 'marketing', label: 'Marketing', icon: Megaphone, color: '#a855f7' },
  { id: 'ai-studio', label: 'AI Studio', icon: Zap, color: '#a855f7' },
];

const billingItems: { id: Page; label: string; icon: typeof LayoutDashboard; color?: string }[] = [
  { id: 'billing', label: 'Subscription', icon: CreditCard, color: '#00d4ff' },
  { id: 'financials', label: 'Financials', icon: Banknote, color: '#10b981' },
  { id: 'integrations', label: 'Integrations', icon: Puzzle, color: '#f59e0b' },
];

export default function Layout({ children, currentPage, onNavigate }: LayoutProps) {
  const { profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const initials = profile?.display_name
    ? profile.display_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  return (
    <div className="flex h-screen overflow-hidden bg-obsidian">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-60 z-30 flex flex-col
        transition-transform duration-300 ease-in-out
        lg:static lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}
        style={{
          background: 'linear-gradient(180deg, #0e1118 0%, #090b10 100%)',
          borderRight: '1px solid rgba(255,255,255,0.05)',
        }}>

        {/* Top chrome line */}
        <div className="h-px w-full" style={{ background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.4), transparent)' }} />

        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5">
          <div className="relative w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)', boxShadow: '0 0 16px rgba(0,212,255,0.35)' }}>
            <Mic className="w-4 h-4 text-graphite-200" />
            <div className="absolute -inset-px rounded-xl opacity-30"
              style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.3) 0%, transparent 60%)' }} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-chrome-100 text-sm tracking-wide truncate">WCS PodStudio</div>
            <div className="text-chrome-500 text-[10px] tracking-widest uppercase truncate">Creator Studio</div>
          </div>
          <button className="lg:hidden btn-ghost p-1.5" onClick={() => setSidebarOpen(false)}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 mb-2">
          <div className="h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-2 space-y-0.5 overflow-y-auto">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${currentPage === id ? 'nav-item-active' : ''}`}
              onClick={() => { onNavigate(id); setSidebarOpen(false); }}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 text-left">{label}</span>
              {currentPage === id && <div className="w-1.5 h-1.5 rounded-full bg-cyan-500" style={{ boxShadow: '0 0 6px rgba(0,212,255,0.8)' }} />}
            </button>
          ))}

          {/* Growth & AI section */}
          <div className="pt-4 pb-1 px-3">
            <div className="text-[10px] font-semibold tracking-widest uppercase text-chrome-500">Growth & AI</div>
          </div>
          {growthItems.map(({ id, label, icon: Icon, color }) => {
            const isActive = currentPage === id;
            const c = color ?? '#8899b0';
            return (
              <button key={id}
                className="nav-item w-full"
                style={isActive ? { background: `${c}10`, border: `1px solid ${c}20`, color: c } : {}}
                onClick={() => { onNavigate(id); setSidebarOpen(false); }}>
                <Icon className="w-4 h-4 flex-shrink-0" style={{ color: isActive ? c : undefined }} />
                <span className="flex-1 text-left">{label}</span>
                {isActive && <div className="w-1.5 h-1.5 rounded-full" style={{ background: c, boxShadow: `0 0 6px ${c}` }} />}
              </button>
            );
          })}

          {/* Billing & Finance section */}
          <div className="pt-4 pb-1 px-3">
            <div className="text-[10px] font-semibold tracking-widest uppercase text-chrome-500">Billing</div>
          </div>
          {billingItems.map(({ id, label, icon: Icon, color }) => {
            const isActive = currentPage === id;
            const c = color ?? '#8899b0';
            return (
              <button key={id}
                className="nav-item w-full"
                style={isActive ? { background: `${c}10`, border: `1px solid ${c}20`, color: c } : {}}
                onClick={() => { onNavigate(id); setSidebarOpen(false); }}>
                <Icon className="w-4 h-4 flex-shrink-0" style={{ color: isActive ? c : undefined }} />
                <span className="flex-1 text-left">{label}</span>
                {isActive && <div className="w-1.5 h-1.5 rounded-full" style={{ background: c, boxShadow: `0 0 6px ${c}` }} />}
              </button>
            );
          })}
        </nav>

        <div className="px-3 mb-2">
          <div className="h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />
        </div>

        {/* Bottom */}
        <div className="px-3 py-3 space-y-0.5">
          <button className="nav-item w-full">
            <Settings className="w-4 h-4 flex-shrink-0" />
            <span>Settings</span>
          </button>
          <button className="nav-item w-full" onClick={signOut}>
            <LogOut className="w-4 h-4 flex-shrink-0" />
            <span>Sign Out</span>
          </button>

          {/* User card */}
          <div className="flex items-center gap-3 px-3 py-3 mt-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-graphite-200"
              style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' }}>
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-chrome-200 truncate">{profile?.display_name || 'User'}</div>
              <div className="text-[10px] text-chrome-500 capitalize tracking-wide">{profile?.role || 'creator'}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-14 flex items-center px-4 gap-3 flex-shrink-0"
          style={{
            background: 'rgba(9,11,16,0.95)',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            backdropFilter: 'blur(20px)',
          }}>
          <button className="btn-ghost p-2 lg:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5" />
          </button>

          {/* Page breadcrumb */}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-chrome-500 text-xs tracking-widest uppercase">Studio</span>
            <ChevronRight className="w-3 h-3 text-chrome-500" />
            <span className="text-chrome-200 font-medium text-xs capitalize">
              {{
                'ai-studio': 'AI Studio',
                'affiliate': 'Affiliate Center',
                'billing': 'Subscription',
                'financials': 'Financials',
                'integrations': 'Integrations',
              }[currentPage] ?? currentPage}
            </span>
          </div>

          <div className="flex-1" />

          {/* Status pill */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs"
            style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            <span className="text-success font-medium">All Systems Operational</span>
          </div>

          <button className="btn-ghost p-2 relative">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-500"
              style={{ boxShadow: '0 0 6px rgba(0,212,255,0.8)' }} />
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
