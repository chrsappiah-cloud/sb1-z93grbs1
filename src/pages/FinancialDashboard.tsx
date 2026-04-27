import { useEffect, useState } from 'react';
import {
  DollarSign, TrendingUp, Users, ArrowUpRight, ArrowDownRight,
  Plus, CheckCircle, Clock, XCircle, AlertCircle, RefreshCw,
  Download, Send, Building2, Apple, CreditCard, BarChart2,
  ChevronDown, Filter, Banknote, Wallet, PieChart, Activity
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface Transfer {
  id: string; reference: string; transfer_type: string; amount: number;
  currency: string; status: string; bank_account_last4: string; bank_name: string;
  description: string; scheduled_date: string | null; processed_at: string | null;
  created_at: string;
}

const mockTransfers: Transfer[] = [
  { id: 't1', reference: 'TXN-A1B2C3', transfer_type: 'payout', amount: 3240.00, currency: 'GBP', status: 'completed', bank_account_last4: '4821', bank_name: 'Barclays Business', description: 'March net revenue payout', scheduled_date: '2026-04-05', processed_at: '2026-04-05T14:22:00Z', created_at: '2026-04-03T09:00:00Z' },
  { id: 't2', reference: 'TXN-D4E5F6', transfer_type: 'payout', amount: 1850.00, currency: 'GBP', status: 'completed', bank_account_last4: '4821', bank_name: 'Barclays Business', description: 'February net revenue payout', scheduled_date: '2026-03-05', processed_at: '2026-03-05T11:08:00Z', created_at: '2026-03-03T09:00:00Z' },
  { id: 't3', reference: 'TXN-G7H8I9', transfer_type: 'investor_distribution', amount: 620.00, currency: 'GBP', status: 'completed', bank_account_last4: '9934', bank_name: 'HSBC', description: 'Q1 investor distribution', scheduled_date: '2026-04-15', processed_at: '2026-04-15T10:00:00Z', created_at: '2026-04-10T09:00:00Z' },
  { id: 't4', reference: 'TXN-J1K2L3', transfer_type: 'payout', amount: 2980.50, currency: 'GBP', status: 'processing', bank_account_last4: '4821', bank_name: 'Barclays Business', description: 'April net revenue payout', scheduled_date: '2026-05-05', processed_at: null, created_at: '2026-04-25T09:00:00Z' },
  { id: 't5', reference: 'TXN-M4N5O6', transfer_type: 'refund', amount: 29.00, currency: 'GBP', status: 'completed', bank_account_last4: '', bank_name: 'Apple', description: 'Customer refund via Apple IAP', scheduled_date: null, processed_at: '2026-04-18T08:30:00Z', created_at: '2026-04-17T15:00:00Z' },
  { id: 't6', reference: 'TXN-P7Q8R9', transfer_type: 'fee', amount: 142.80, currency: 'GBP', status: 'completed', bank_account_last4: '', bank_name: 'Apple', description: "Apple 15% platform fee — March", scheduled_date: '2026-04-05', processed_at: '2026-04-05T14:22:00Z', created_at: '2026-04-03T09:00:00Z' },
];

const mockRevenue = {
  mrr: 2980.50,
  arr: 35766,
  gross: 18420,
  net: 15657,
  appleFee: 2763,
  refunds: 87,
  newSubs: 34,
  churn: 3,
  free: 412,
  creator: 98,
  investor: 7,
  enterprise: 3,
};

const monthlyRevenue = [
  { month: 'Nov', gross: 11200, net: 9520 },
  { month: 'Dec', gross: 12400, net: 10540 },
  { month: 'Jan', gross: 13100, net: 11135 },
  { month: 'Feb', gross: 14800, net: 12580 },
  { month: 'Mar', gross: 16900, net: 14365 },
  { month: 'Apr', gross: 18420, net: 15657 },
];
const maxRev = Math.max(...monthlyRevenue.map(m => m.gross));

const transferTypeLabels: Record<string, string> = {
  payout: 'Revenue Payout', refund: 'Customer Refund',
  fee: 'Platform Fee', adjustment: 'Adjustment',
  investor_distribution: 'Investor Distribution',
};
const transferTypeColors: Record<string, string> = {
  payout: '#10b981', refund: '#ef4444', fee: '#f59e0b',
  adjustment: '#8899b0', investor_distribution: '#f59e0b',
};

function statusStyle(status: string) {
  const map: Record<string, { bg: string; color: string; dot: string }> = {
    completed:  { bg: 'rgba(16,185,129,0.08)',  color: '#10b981', dot: '#10b981' },
    processing: { bg: 'rgba(0,212,255,0.08)',   color: '#00d4ff', dot: '#00d4ff' },
    pending:    { bg: 'rgba(245,158,11,0.08)',  color: '#f59e0b', dot: '#f59e0b' },
    failed:     { bg: 'rgba(239,68,68,0.08)',   color: '#ef4444', dot: '#ef4444' },
    cancelled:  { bg: 'rgba(200,214,229,0.06)', color: '#8899b0', dot: '#8899b0' },
  };
  return map[status] ?? map.pending;
}

export default function FinancialDashboard() {
  const { user, profile } = useAuth();
  const [transfers, setTransfers] = useState<Transfer[]>(mockTransfers);
  const [tab, setTab] = useState<'overview' | 'transfers' | 'subscriptions'>('overview');
  const [showInitiateModal, setShowInitiateModal] = useState(false);
  const [filterType, setFilterType] = useState('all');
  const [form, setForm] = useState({ amount: '', bank_name: '', bank_account_last4: '', sort_code: '', description: '', transfer_type: 'payout', scheduled_date: '' });
  const [initiating, setInitiating] = useState(false);

  const isAdmin = profile?.role === 'admin' || profile?.role === 'superAdmin';

  const filteredTransfers = filterType === 'all'
    ? transfers
    : transfers.filter(t => t.transfer_type === filterType);

  async function initiateTransfer() {
    if (!form.amount || !form.bank_name) return;
    setInitiating(true);
    await new Promise(r => setTimeout(r, 1000));
    const ref = `TXN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setTransfers(prev => [{
      id: `t${Date.now()}`,
      reference: ref,
      transfer_type: form.transfer_type,
      amount: parseFloat(form.amount),
      currency: 'GBP',
      status: 'pending',
      bank_account_last4: form.bank_account_last4,
      bank_name: form.bank_name,
      description: form.description,
      scheduled_date: form.scheduled_date || null,
      processed_at: null,
      created_at: new Date().toISOString(),
    }, ...prev]);
    setInitiating(false);
    setShowInitiateModal(false);
    setForm({ amount: '', bank_name: '', bank_account_last4: '', sort_code: '', description: '', transfer_type: 'payout', scheduled_date: '' });
    setTab('transfers');
  }

  const planDist = [
    { label: 'Free', count: mockRevenue.free, color: '#8899b0', pct: Math.round((mockRevenue.free / (mockRevenue.free + mockRevenue.creator + mockRevenue.investor + mockRevenue.enterprise)) * 100) },
    { label: 'Creator Pro', count: mockRevenue.creator, color: '#00d4ff', pct: Math.round((mockRevenue.creator / (mockRevenue.free + mockRevenue.creator + mockRevenue.investor + mockRevenue.enterprise)) * 100) },
    { label: 'Investor', count: mockRevenue.investor, color: '#f59e0b', pct: Math.round((mockRevenue.investor / (mockRevenue.free + mockRevenue.creator + mockRevenue.investor + mockRevenue.enterprise)) * 100) },
    { label: 'Enterprise', count: mockRevenue.enterprise, color: '#a855f7', pct: Math.round((mockRevenue.enterprise / (mockRevenue.free + mockRevenue.creator + mockRevenue.investor + mockRevenue.enterprise)) * 100) },
  ];

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64 p-6">
        <div className="glass-card p-8 text-center max-w-sm">
          <AlertCircle className="w-10 h-10 text-danger mx-auto mb-3 opacity-60" />
          <h3 className="font-bold text-chrome-100 mb-2">Admin Access Required</h3>
          <p className="text-chrome-muted text-sm">The financial dashboard is restricted to administrator accounts only.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Admin</div>
          <h1 className="text-2xl font-bold text-chrome-100">Financial Dashboard</h1>
          <p className="text-chrome-muted text-sm mt-1">Monitor revenue, manage bank transfers, and track subscription distributions.</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" /> Export
          </button>
          <button className="btn-primary flex items-center gap-2 text-sm" onClick={() => setShowInitiateModal(true)}>
            <Send className="w-4 h-4" /> Initiate Transfer
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Monthly Recurring Revenue', value: `£${mockRevenue.mrr.toLocaleString()}`, icon: TrendingUp, color: '#10b981', glow: 'rgba(16,185,129,0.15)', change: '+12.4%', up: true },
          { label: 'Annual Run Rate', value: `£${mockRevenue.arr.toLocaleString()}`, icon: BarChart2, color: '#00d4ff', glow: 'rgba(0,212,255,0.15)', change: '+18.1%', up: true },
          { label: 'Net Revenue (YTD)', value: `£${mockRevenue.net.toLocaleString()}`, icon: Wallet, color: '#f59e0b', glow: 'rgba(245,158,11,0.15)', change: '+9.3%', up: true },
          { label: 'Apple Fees (YTD)', value: `£${mockRevenue.appleFee.toLocaleString()}`, icon: Apple, color: '#8899b0', glow: 'rgba(200,214,229,0.08)', change: '-£142', up: false },
        ].map(({ label, value, icon: Icon, color, glow, change, up }) => (
          <div key={label} className="stat-card overflow-hidden">
            <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full pointer-events-none"
              style={{ background: `radial-gradient(circle, ${color} 0%, transparent 70%)`, opacity: 0.2 }} />
            <div className="flex items-start justify-between">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: glow, border: `1px solid ${color}30` }}>
                <Icon className="w-4 h-4" style={{ color }} />
              </div>
              <span className={`text-xs font-semibold flex items-center gap-0.5 ${up ? 'text-success' : 'text-danger'}`}>
                {up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}{change}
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
          { id: 'overview', label: 'Overview' },
          { id: 'transfers', label: 'Transfers' },
          { id: 'subscriptions', label: 'Subscriptions' },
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

      {/* Overview Tab */}
      {tab === 'overview' && (
        <div className="grid lg:grid-cols-3 gap-5">
          {/* Revenue chart */}
          <div className="glass-card p-6 lg:col-span-2">
            <h2 className="font-semibold text-chrome-100 mb-5 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-500" /> Revenue Trend (6 months)
            </h2>
            <div className="flex items-end gap-3 h-44">
              {monthlyRevenue.map((m, i) => (
                <div key={m.month} className="flex-1 flex flex-col items-center gap-1 group">
                  <div className="w-full relative flex flex-col gap-0.5">
                    {/* Net bar */}
                    <div className="w-full rounded-t-sm transition-all duration-500"
                      style={{
                        height: `${(m.net / maxRev) * 160}px`,
                        background: i === monthlyRevenue.length - 1
                          ? 'linear-gradient(to top, #10b981, #34d399)'
                          : 'linear-gradient(to top, rgba(16,185,129,0.4), rgba(16,185,129,0.65))',
                        boxShadow: i === monthlyRevenue.length - 1 ? '0 0 12px rgba(16,185,129,0.4)' : 'none',
                      }} />
                  </div>
                  <span className="text-[10px] text-chrome-500">{m.month}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mt-3 text-xs text-chrome-muted">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ background: '#10b981' }} />Net Revenue</span>
              <div className="flex-1" />
              <div className="text-right">
                <span className="text-success font-semibold">£15,657</span>
                <span className="text-chrome-500"> net this period</span>
              </div>
            </div>
          </div>

          {/* Apple fee breakdown */}
          <div className="glass-card p-6 flex flex-col gap-4">
            <h2 className="font-semibold text-chrome-100 flex items-center gap-2">
              <Apple className="w-4 h-4 text-chrome-400" /> Apple Fee Breakdown
            </h2>
            {[
              { label: 'Gross Revenue', value: `£${mockRevenue.gross.toLocaleString()}`, color: '#00d4ff' },
              { label: 'Apple Fee (15%)', value: `-£${mockRevenue.appleFee.toLocaleString()}`, color: '#ef4444' },
              { label: 'Refunds', value: `-£${mockRevenue.refunds}`, color: '#ef4444' },
              { label: 'Net Revenue', value: `£${mockRevenue.net.toLocaleString()}`, color: '#10b981' },
            ].map((row, i) => (
              <div key={row.label}>
                {i === 3 && <div className="h-px" style={{ background: 'rgba(255,255,255,0.07)' }} />}
                <div className={`flex items-center justify-between ${i === 3 ? 'mt-2' : ''}`}>
                  <span className="text-sm text-chrome-muted">{row.label}</span>
                  <span className={`text-sm font-bold ${i === 3 ? 'text-base' : ''}`} style={{ color: row.color }}>{row.value}</span>
                </div>
              </div>
            ))}
            <div className="pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="text-xs text-chrome-muted">Small Business Programme rate applied. Apple charges 15% for developers earning under $1M/year annually.</div>
            </div>
          </div>

          {/* Pending transfers */}
          <div className="glass-card p-6 lg:col-span-3">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-chrome-100 flex items-center gap-2">
                <Banknote className="w-4 h-4 text-cyan-500" /> Pending & Recent Transfers
              </h2>
              <button className="btn-ghost text-xs flex items-center gap-1.5" onClick={() => setTab('transfers')}>
                View all <ChevronDown className="w-3 h-3 rotate-[-90deg]" />
              </button>
            </div>
            <div className="space-y-2">
              {transfers.filter(t => t.status === 'pending' || t.status === 'processing').concat(transfers.filter(t => t.status === 'completed').slice(0, 2)).slice(0, 5).map(tx => {
                const ss = statusStyle(tx.status);
                const tc = transferTypeColors[tx.transfer_type] ?? '#8899b0';
                return (
                  <div key={tx.id} className="flex items-center gap-4 p-3 rounded-xl"
                    style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: `${tc}10`, border: `1px solid ${tc}20` }}>
                      <Banknote className="w-3.5 h-3.5" style={{ color: tc }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-chrome-200 truncate">{tx.description || transferTypeLabels[tx.transfer_type]}</div>
                      <div className="text-[10px] text-chrome-500 font-mono">{tx.reference} · {tx.bank_name}</div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                        style={{ background: ss.bg, color: ss.color }}>
                        <span className="inline-block w-1.5 h-1.5 rounded-full mr-1" style={{ background: ss.dot }} />
                        {tx.status}
                      </span>
                      <span className="font-bold text-sm text-chrome-100">£{tx.amount.toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Transfers Tab */}
      {tab === 'transfers' && (
        <div className="space-y-4">
          {/* Filter */}
          <div className="flex items-center gap-3 flex-wrap">
            <Filter className="w-4 h-4 text-chrome-muted" />
            {['all', 'payout', 'investor_distribution', 'refund', 'fee'].map(type => (
              <button key={type} onClick={() => setFilterType(type)}
                className="text-xs px-3 py-1.5 rounded-lg capitalize transition-smooth"
                style={{
                  background: filterType === type ? 'rgba(0,212,255,0.10)' : 'rgba(255,255,255,0.04)',
                  color: filterType === type ? '#00d4ff' : '#8899b0',
                  border: `1px solid ${filterType === type ? 'rgba(0,212,255,0.25)' : 'rgba(255,255,255,0.06)'}`,
                }}>
                {type === 'all' ? 'All' : transferTypeLabels[type] ?? type}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            {filteredTransfers.map(tx => {
              const ss = statusStyle(tx.status);
              const tc = transferTypeColors[tx.transfer_type] ?? '#8899b0';
              return (
                <div key={tx.id} className="glass-card p-4 flex flex-wrap items-center gap-4 glass-card-hover">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${tc}10`, border: `1px solid ${tc}20` }}>
                    <Banknote className="w-4 h-4" style={{ color: tc }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-chrome-200">{transferTypeLabels[tx.transfer_type] ?? tx.transfer_type}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                        style={{ background: ss.bg, color: ss.color, border: `1px solid ${ss.color}20` }}>
                        <span className="inline-block w-1.5 h-1.5 rounded-full mr-1.5" style={{ background: ss.dot, boxShadow: `0 0 4px ${ss.dot}` }} />
                        {tx.status}
                      </span>
                    </div>
                    <div className="text-xs text-chrome-muted mt-0.5">{tx.description}</div>
                    <div className="flex items-center gap-3 mt-1 text-[10px] text-chrome-500">
                      <span className="font-mono">{tx.reference}</span>
                      {tx.bank_name && <span>{tx.bank_name}{tx.bank_account_last4 ? ` ···${tx.bank_account_last4}` : ''}</span>}
                      {tx.scheduled_date && <span>Scheduled: {tx.scheduled_date}</span>}
                      {tx.processed_at && <span>Processed: {new Date(tx.processed_at).toLocaleDateString('en-GB')}</span>}
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <div className="font-bold text-chrome-100 text-sm">£{tx.amount.toLocaleString()}</div>
                    <div className="text-[10px] text-chrome-500">{tx.currency}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Subscriptions Tab */}
      {tab === 'subscriptions' && (
        <div className="grid lg:grid-cols-2 gap-5">
          {/* Plan distribution */}
          <div className="glass-card p-6">
            <h2 className="font-semibold text-chrome-100 mb-5 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-cyan-500" /> Plan Distribution
            </h2>
            <div className="space-y-4">
              {planDist.map(p => (
                <div key={p.label}>
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-chrome-muted flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full" style={{ background: p.color, boxShadow: `0 0 6px ${p.color}` }} />
                      {p.label}
                    </span>
                    <span className="text-chrome-200 font-semibold">{p.count} users · {p.pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${p.pct}%`, background: p.color, boxShadow: `0 0 8px ${p.color}40` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 grid grid-cols-2 gap-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
              <div>
                <div className="text-xl font-bold text-chrome-100">{mockRevenue.newSubs}</div>
                <div className="text-xs text-chrome-muted">New subs this month</div>
              </div>
              <div>
                <div className="text-xl font-bold text-danger">{mockRevenue.churn}</div>
                <div className="text-xs text-chrome-muted">Churned this month</div>
              </div>
            </div>
          </div>

          {/* Revenue by plan */}
          <div className="glass-card p-6">
            <h2 className="font-semibold text-chrome-100 mb-5 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-gold-400" /> Revenue by Plan
            </h2>
            <div className="space-y-4">
              {[
                { label: 'Creator Pro', monthly: 29, users: mockRevenue.creator, color: '#00d4ff' },
                { label: 'Investor', monthly: 0, users: mockRevenue.investor, color: '#f59e0b', note: 'Complimentary' },
                { label: 'Enterprise', monthly: 199, users: mockRevenue.enterprise, color: '#a855f7' },
              ].map(p => {
                const rev = p.monthly * p.users;
                return (
                  <div key={p.label} className="flex items-center justify-between p-3 rounded-xl"
                    style={{ background: `${p.color}06`, border: `1px solid ${p.color}15` }}>
                    <div className="flex items-center gap-3">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
                      <div>
                        <div className="text-sm font-semibold text-chrome-200">{p.label}</div>
                        <div className="text-[10px] text-chrome-500">{p.users} users · {p.note ?? `£${p.monthly}/mo`}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold" style={{ color: p.color }}>
                        {rev > 0 ? `£${rev.toLocaleString()}` : '—'}
                      </div>
                      <div className="text-[10px] text-chrome-500">MRR</div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 flex items-center justify-between p-3 rounded-xl"
              style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
              <span className="font-semibold text-chrome-200 text-sm">Total MRR</span>
              <span className="font-bold text-success text-lg">£{mockRevenue.mrr.toLocaleString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Initiate Transfer Modal */}
      {showInitiateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-lg rounded-2xl relative overflow-hidden"
            style={{ background: 'linear-gradient(145deg, #1a1f2e 0%, #111520 100%)', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 20px 60px rgba(0,0,0,0.8)' }}>
            <div className="absolute top-0 left-0 right-0 h-px"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(16,185,129,0.6), transparent)' }} />
            <div className="p-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="text-xs font-semibold tracking-widest uppercase text-success mb-0.5">Financial</div>
              <h2 className="text-lg font-bold text-chrome-100">Initiate Bank Transfer</h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Transfer Type</label>
                  <div className="relative">
                    <select className="input pr-8 appearance-none" value={form.transfer_type}
                      onChange={e => setForm(f => ({ ...f, transfer_type: e.target.value }))}>
                      <option value="payout">Revenue Payout</option>
                      <option value="investor_distribution">Investor Distribution</option>
                      <option value="adjustment">Adjustment</option>
                    </select>
                    <ChevronDown className="absolute right-3 top-3 w-4 h-4 text-chrome-muted pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="label">Amount (GBP) *</label>
                  <input className="input" type="number" placeholder="0.00" step="0.01"
                    value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Bank Name *</label>
                  <input className="input" placeholder="e.g. Barclays Business"
                    value={form.bank_name} onChange={e => setForm(f => ({ ...f, bank_name: e.target.value }))} />
                </div>
                <div>
                  <label className="label">Account Last 4 Digits</label>
                  <input className="input" placeholder="4821" maxLength={4}
                    value={form.bank_account_last4} onChange={e => setForm(f => ({ ...f, bank_account_last4: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <input className="input" placeholder="e.g. April net revenue payout"
                  value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div>
                <label className="label">Scheduled Date</label>
                <input className="input" type="date"
                  value={form.scheduled_date} onChange={e => setForm(f => ({ ...f, scheduled_date: e.target.value }))} />
              </div>
              <div className="px-4 py-3 rounded-xl flex items-start gap-3"
                style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
                <AlertCircle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" />
                <p className="text-xs text-chrome-muted">This transfer will be logged and visible in the audit trail. Ensure amount and bank details are correct before confirming.</p>
              </div>
            </div>
            <div className="flex gap-3 p-6 pt-0">
              <button className="btn-secondary flex-1" onClick={() => setShowInitiateModal(false)}>Cancel</button>
              <button
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-smooth disabled:opacity-50"
                disabled={!form.amount || !form.bank_name || initiating}
                onClick={initiateTransfer}
                style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', boxShadow: initiating ? 'none' : '0 0 16px rgba(16,185,129,0.3)' }}>
                {initiating ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send className="w-4 h-4" /> Initiate Transfer</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
