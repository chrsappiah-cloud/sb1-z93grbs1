import { useState, FormEvent } from 'react';
import { Mic, AudioWaveform as Waveform, Radio, BarChart2, Globe, Zap, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function WaveformIcon() {
  return (
    <div className="flex items-end gap-0.5 h-5">
      {[3, 5, 8, 6, 10, 7, 4, 9, 5, 3, 7, 8, 5].map((h, i) => (
        <div
          key={i}
          className="w-0.5 rounded-full bg-cyan-500"
          style={{
            height: `${h * 2}px`,
            animation: `waveform ${0.8 + i * 0.1}s ease-in-out infinite`,
            animationDelay: `${i * 0.07}s`,
            opacity: 0.7 + (i % 3) * 0.1,
          }}
        />
      ))}
    </div>
  );
}

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    if (mode === 'login') {
      const { error } = await signIn(email, password);
      if (error) setError(error.message);
    } else {
      if (!displayName.trim()) { setError('Display name is required.'); setLoading(false); return; }
      const { error } = await signUp(email, password, displayName);
      if (error) setError(error.message);
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex overflow-hidden relative" style={{ background: 'linear-gradient(160deg, #060709 0%, #0a0e1a 50%, #07090e 100%)' }}>

      {/* Ambient glows */}
      <div className="absolute top-0 left-1/3 w-[600px] h-[600px] rounded-full opacity-[0.06] pointer-events-none"
        style={{ background: 'radial-gradient(circle, #00d4ff 0%, transparent 70%)', transform: 'translate(-50%, -30%)' }} />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full opacity-[0.05] pointer-events-none"
        style={{ background: 'radial-gradient(circle, #a855f7 0%, transparent 70%)', transform: 'translate(50%, 30%)' }} />

      {/* Left cinematic panel */}
      <div className="hidden lg:flex w-[560px] flex-shrink-0 flex-col relative overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #0c1018 0%, #080b12 100%)', borderRight: '1px solid rgba(255,255,255,0.05)' }}>

        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'linear-gradient(rgba(0,212,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,1) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

        {/* Top glow sweep */}
        <div className="absolute top-0 left-0 right-0 h-px"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.6), transparent)' }} />

        <div className="relative z-10 flex flex-col h-full p-12">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-16">
            <div className="relative w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)', boxShadow: '0 0 20px rgba(0,212,255,0.4)' }}>
              <Mic className="w-5 h-5 text-graphite-200" />
            </div>
            <div>
              <div className="font-bold text-chrome-200 tracking-wide text-sm">WCS PodStudio</div>
              <div className="text-xs text-chrome-500 tracking-widest uppercase">World Class Scholars</div>
            </div>
          </div>

          {/* Hero text */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-6">
              <WaveformIcon />
              <span className="text-xs text-cyan-500 font-semibold tracking-widest uppercase">Now Live</span>
            </div>
            <h1 className="text-5xl font-bold leading-[1.05] mb-6 tracking-tight">
              <span className="text-chrome-100">Your Podcast</span>
              <br />
              <span className="text-gradient-cyan">Production Studio</span>
            </h1>
            <p className="text-chrome-muted text-base leading-relaxed max-w-sm">
              Create, distribute, monetize, and repurpose mission-driven podcast content — all from one intelligent platform.
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 mt-10 mb-12">
              {[
                { value: '99.9%', label: 'Uptime' },
                { value: '225+', label: 'CDN Nodes' },
                { value: '40+', label: 'Directories' },
              ].map(s => (
                <div key={s.label} className="text-center p-4 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div className="text-xl font-bold text-gradient-cyan">{s.value}</div>
                  <div className="text-xs text-chrome-500 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Feature list */}
            <div className="space-y-4">
              {[
                { icon: Radio, label: 'Multi-show publishing with RSS 2.0 + Podcasting 2.0', color: 'text-cyan-500' },
                { icon: BarChart2, label: 'Real-time analytics across all distribution channels', color: 'text-violet-400' },
                { icon: Globe, label: 'One-click syndication to Spotify, Apple, Google, Amazon', color: 'text-success' },
                { icon: Zap, label: 'AI-powered transcripts, summaries & affiliate campaigns', color: 'text-gold-DEFAULT' },
                { icon: Shield, label: 'Care-aware language review for sensitive content', color: 'text-chrome-muted' },
              ].map(({ icon: Icon, label, color }) => (
                <div key={label} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <Icon className={`w-3.5 h-3.5 ${color}`} />
                  </div>
                  <span className="text-chrome-muted text-sm">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-chrome-500 text-xs tracking-wide mt-8">
            © {new Date().getFullYear()} World Class Scholars. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right auth panel */}
      <div className="flex-1 flex items-center justify-center p-8 relative z-10">
        <div className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' }}>
              <Mic className="w-4 h-4 text-graphite-200" />
            </div>
            <span className="font-bold text-chrome-200">WCS PodStudio</span>
          </div>

          {/* Card */}
          <div className="relative rounded-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.03) 100%)',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}>

            {/* Top chrome line */}
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(0,212,255,0.5), transparent)' }} />

            <div className="p-8">
              <div className="mb-2">
                <span className="text-xs font-semibold tracking-widest uppercase text-cyan-500">
                  {mode === 'login' ? 'Creator Login' : 'Get Started'}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-chrome-100 mb-1">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="text-chrome-muted text-sm mb-8">
                {mode === 'login' ? 'Sign in to your podcast studio' : 'Start producing world-class content today'}
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="label">Display Name</label>
                    <input className="input" type="text" placeholder="Dr. Jane Smith"
                      value={displayName} onChange={e => setDisplayName(e.target.value)} required />
                  </div>
                )}
                <div>
                  <label className="label">Email Address</label>
                  <input className="input" type="email" placeholder="you@example.com"
                    value={email} onChange={e => setEmail(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Password</label>
                  <input className="input" type="password"
                    placeholder={mode === 'register' ? 'At least 6 characters' : '••••••••'}
                    value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
                </div>

                {error && (
                  <div className="px-4 py-3 rounded-xl text-sm text-danger"
                    style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                    {error}
                  </div>
                )}

                <button type="submit" className="btn-primary w-full mt-2 text-sm" disabled={loading}>
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-graphite-200 border-t-transparent rounded-full animate-spin" />
                      Please wait...
                    </span>
                  ) : mode === 'login' ? 'Sign In to Studio' : 'Create Account'}
                </button>
              </form>

              <div className="mt-6 text-center">
                <span className="text-chrome-500 text-sm">
                  {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                </span>
                <button
                  className="text-cyan-500 text-sm font-semibold hover:text-cyan-300 transition-smooth"
                  onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
                >
                  {mode === 'login' ? 'Sign up' : 'Sign in'}
                </button>
              </div>
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex items-center justify-center gap-6 mt-6">
            {['End-to-End Encrypted', 'SOC 2 Ready', 'GDPR Compliant'].map(b => (
              <span key={b} className="text-xs text-chrome-500 flex items-center gap-1">
                <span className="w-1 h-1 rounded-full bg-success inline-block" />
                {b}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
