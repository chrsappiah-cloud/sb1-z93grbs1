import { useEffect, useState } from 'react';
import {
  Check, Zap, Crown, Building2, Sparkles, ChevronRight,
  Apple, Shield, RefreshCw, AlertCircle, Clock, Star,
  ArrowUpRight, Gift, BadgeCheck
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface Plan {
  id: string; name: string; slug: string; tier: string; description: string;
  price_monthly: number; price_annual: number;
  apple_product_id_monthly: string; apple_product_id_annual: string;
  features: string[]; limits: Record<string, number>; sort_order: number;
}

interface UserSubscription {
  id: string; plan_id: string; status: string; billing_period: string;
  current_period_end: string | null; amount_paid: number; currency: string;
}

const tierMeta: Record<string, { icon: typeof Zap; color: string; glow: string; bg: string; badge?: string }> = {
  free:       { icon: Sparkles,  color: '#8899b0', glow: 'rgba(200,214,229,0.15)', bg: 'rgba(200,214,229,0.04)', badge: undefined },
  creator:    { icon: Zap,       color: '#00d4ff', glow: 'rgba(0,212,255,0.2)',    bg: 'rgba(0,212,255,0.05)',   badge: 'Popular' },
  investor:   { icon: Crown,     color: '#f59e0b', glow: 'rgba(245,158,11,0.2)',   bg: 'rgba(245,158,11,0.05)', badge: 'Invite Only' },
  enterprise: { icon: Building2, color: '#a855f7', glow: 'rgba(168,85,247,0.2)',   bg: 'rgba(168,85,247,0.05)', badge: 'Custom' },
};

const eventTypeLabels: Record<string, string> = {
  purchased: 'Purchased', renewed: 'Renewed', upgraded: 'Upgraded',
  downgraded: 'Downgraded', cancelled: 'Cancelled', refunded: 'Refunded',
  trial_started: 'Trial Started',
};
const eventTypeColors: Record<string, string> = {
  purchased: '#10b981', renewed: '#00d4ff', upgraded: '#f59e0b',
  downgraded: '#8899b0', cancelled: '#ef4444', refunded: '#ef4444',
  trial_started: '#a855f7',
};

const mockHistory = [
  { id: 'e1', event_type: 'purchased', amount: 29, currency: 'GBP', apple_transaction_id: 'TXN-8A2F19', created_at: '2026-03-01T10:23:00Z' },
  { id: 'e2', event_type: 'renewed', amount: 29, currency: 'GBP', apple_transaction_id: 'TXN-8C4D22', created_at: '2026-04-01T10:23:00Z' },
];

export default function Billing() {
  const { user, profile } = useAuth();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [sub, setSub] = useState<UserSubscription | null>(null);
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [tab, setTab] = useState<'plans' | 'history'>('plans');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('subscription_plans').select('*').order('sort_order'),
      supabase.from('user_subscriptions').select('*').eq('user_id', user.id).maybeSingle(),
    ]).then(([plansRes, subRes]) => {
      if (plansRes.data) {
        setPlans(plansRes.data.map(p => ({ ...p, features: p.features ?? [], limits: p.limits ?? {} })));
      }
      if (subRes.data) setSub(subRes.data);
      setLoading(false);
    });
  }, [user]);

  const currentPlan = plans.find(p => p.id === sub?.plan_id) ?? plans.find(p => p.tier === 'free');

  async function handlePurchase(plan: Plan) {
    if (plan.tier === 'free') return;
    if (plan.tier === 'investor') {
      window.open('mailto:invest@worldclassscholars.org?subject=Investor%20Access%20Request', '_blank');
      return;
    }
    if (plan.tier === 'enterprise') {
      window.open('mailto:hello@worldclassscholars.org?subject=Enterprise%20Enquiry', '_blank');
      return;
    }

    // Simulate Apple IAP flow
    setPurchasing(plan.id);
    await new Promise(r => setTimeout(r, 2000));

    const appleProductId = billingPeriod === 'annual'
      ? plan.apple_product_id_annual
      : plan.apple_product_id_monthly;
    const price = billingPeriod === 'annual' ? plan.price_annual : plan.price_monthly;

    const now = new Date();
    const periodEnd = new Date(now);
    billingPeriod === 'annual' ? periodEnd.setFullYear(periodEnd.getFullYear() + 1) : periodEnd.setMonth(periodEnd.getMonth() + 1);

    if (sub) {
      await supabase.from('user_subscriptions').update({
        plan_id: plan.id, status: 'active', billing_period: billingPeriod,
        apple_original_transaction_id: `SIM-${Date.now()}`,
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        amount_paid: price, updated_at: now.toISOString(),
      }).eq('user_id', user!.id);
    } else {
      await supabase.from('user_subscriptions').insert({
        user_id: user!.id, plan_id: plan.id, status: 'active',
        billing_period: billingPeriod,
        apple_original_transaction_id: `SIM-${Date.now()}`,
        current_period_start: now.toISOString(),
        current_period_end: periodEnd.toISOString(),
        amount_paid: price, currency: 'GBP',
      });
    }

    await supabase.from('subscription_events').insert({
      user_id: user!.id,
      plan_id: plan.id,
      event_type: sub ? 'upgraded' : 'purchased',
      amount: price, currency: 'GBP',
      apple_transaction_id: `SIM-${Date.now()}`,
    });

    setSub({
      id: sub?.id ?? '',
      plan_id: plan.id, status: 'active', billing_period: billingPeriod,
      current_period_end: periodEnd.toISOString(), amount_paid: price, currency: 'GBP',
    });
    setPurchasing(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: 'rgba(0,212,255,0.3)', borderTopColor: '#00d4ff' }} />
      </div>
    );
  }

  const annualSaving = (plan: Plan) =>
    plan.price_monthly > 0
      ? Math.round(100 - (plan.price_annual / (plan.price_monthly * 12)) * 100)
      : 0;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-chrome-500 mb-1">Account</div>
          <h1 className="text-2xl font-bold text-chrome-100">Subscription & Billing</h1>
          <p className="text-chrome-muted text-sm mt-1">Manage your plan, view billing history, and upgrade at any time.</p>
        </div>
        {/* Apple badge */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
          <Apple className="w-4 h-4 text-chrome-400" />
          <span className="text-chrome-muted">Payments via Apple In-App Purchase</span>
        </div>
      </div>

      {/* Current plan banner */}
      {currentPlan && (
        <div className="glass-card p-5 flex flex-wrap items-center gap-4"
          style={{ borderLeft: `3px solid ${tierMeta[currentPlan.tier]?.color ?? '#8899b0'}` }}>
          {(() => {
            const meta = tierMeta[currentPlan.tier];
            const Icon = meta?.icon ?? Sparkles;
            return (
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: meta?.bg, border: `1px solid ${meta?.color}25` }}>
                <Icon className="w-5 h-5" style={{ color: meta?.color }} />
              </div>
            );
          })()}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-chrome-100">{currentPlan.name}</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(16,185,129,0.08)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                {sub?.status ?? 'Active'}
              </span>
            </div>
            <div className="text-xs text-chrome-muted mt-0.5">
              {sub
                ? `${sub.billing_period === 'annual' ? 'Annual' : 'Monthly'} · Renews ${sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}`
                : 'Free plan · No billing required'}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {sub && currentPlan.tier !== 'free' && (
              <div className="text-right">
                <div className="font-bold text-chrome-100">
                  £{sub.billing_period === 'annual' ? currentPlan.price_annual : currentPlan.price_monthly}
                </div>
                <div className="text-[10px] text-chrome-500">/{sub.billing_period === 'annual' ? 'year' : 'month'}</div>
              </div>
            )}
            <button className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1.5"
              onClick={() => setTab('history')}>
              <Clock className="w-3 h-3" /> History
            </button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl w-fit" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
        {(['plans', 'history'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="px-4 py-2 rounded-lg text-sm font-medium capitalize transition-smooth"
            style={{
              background: tab === t ? 'linear-gradient(135deg, #00d4ff 0%, #009cbe 100%)' : 'transparent',
              color: tab === t ? '#0a0b0f' : '#8899b0',
              boxShadow: tab === t ? '0 0 12px rgba(0,212,255,0.25)' : 'none',
            }}>{t === 'plans' ? 'Choose a Plan' : 'Billing History'}</button>
        ))}
      </div>

      {/* Plans Tab */}
      {tab === 'plans' && (
        <>
          {/* Billing toggle */}
          <div className="flex items-center justify-center gap-3">
            <span className="text-sm font-medium" style={{ color: billingPeriod === 'monthly' ? '#c8d6e5' : '#8899b0' }}>Monthly</span>
            <button
              className="relative w-12 h-6 rounded-full transition-smooth"
              style={{ background: billingPeriod === 'annual' ? 'linear-gradient(135deg, #00d4ff, #009cbe)' : 'rgba(255,255,255,0.08)', boxShadow: billingPeriod === 'annual' ? '0 0 12px rgba(0,212,255,0.3)' : 'none' }}
              onClick={() => setBillingPeriod(p => p === 'monthly' ? 'annual' : 'monthly')}>
              <span className="absolute top-1 w-4 h-4 rounded-full transition-all duration-300"
                style={{ left: billingPeriod === 'annual' ? '28px' : '4px', background: '#fff' }} />
            </button>
            <span className="text-sm font-medium flex items-center gap-1.5" style={{ color: billingPeriod === 'annual' ? '#c8d6e5' : '#8899b0' }}>
              Annual
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
                Save up to 17%
              </span>
            </span>
          </div>

          {/* Plan cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {plans.map(plan => {
              const meta = tierMeta[plan.tier] ?? tierMeta.free;
              const Icon = meta.icon;
              const isCurrent = currentPlan?.id === plan.id;
              const price = billingPeriod === 'annual' ? plan.price_annual : plan.price_monthly;
              const saving = annualSaving(plan);
              const isHighlighted = plan.tier === 'creator';

              return (
                <div key={plan.id}
                  className="glass-card flex flex-col relative overflow-hidden"
                  style={{
                    border: isHighlighted ? `1px solid ${meta.color}40` : undefined,
                    boxShadow: isHighlighted ? `0 0 30px ${meta.glow}` : undefined,
                  }}>
                  {/* Top chrome line */}
                  <div className="h-0.5 w-full"
                    style={{ background: `linear-gradient(90deg, transparent, ${meta.color}, transparent)` }} />

                  {/* Badge */}
                  {meta.badge && (
                    <div className="absolute top-3 right-3">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{ background: `${meta.color}18`, color: meta.color, border: `1px solid ${meta.color}30` }}>
                        {meta.badge}
                      </span>
                    </div>
                  )}

                  <div className="p-5 flex-1 flex flex-col gap-4">
                    {/* Icon + name */}
                    <div>
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                        style={{ background: meta.bg, border: `1px solid ${meta.color}25` }}>
                        <Icon className="w-5 h-5" style={{ color: meta.color }} />
                      </div>
                      <h3 className="font-bold text-chrome-100">{plan.name}</h3>
                      <p className="text-xs text-chrome-muted mt-1 leading-relaxed">{plan.description}</p>
                    </div>

                    {/* Price */}
                    <div>
                      {plan.price_monthly === 0 && plan.tier !== 'enterprise' ? (
                        <div className="flex items-baseline gap-1">
                          <span className="text-3xl font-bold text-chrome-100">Free</span>
                          {plan.tier === 'investor' && <span className="text-xs text-chrome-muted">· by invitation</span>}
                        </div>
                      ) : plan.tier === 'enterprise' ? (
                        <div className="text-2xl font-bold text-chrome-100">Custom</div>
                      ) : (
                        <div>
                          <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-bold text-chrome-100">£{billingPeriod === 'annual' ? (plan.price_annual / 12).toFixed(0) : plan.price_monthly}</span>
                            <span className="text-xs text-chrome-muted">/month</span>
                          </div>
                          {billingPeriod === 'annual' && saving > 0 && (
                            <div className="text-xs mt-0.5" style={{ color: '#10b981' }}>
                              £{plan.price_annual}/year · save {saving}%
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Features */}
                    <ul className="space-y-2 flex-1">
                      {(plan.features as unknown as string[]).map(f => (
                        <li key={f} className="flex items-start gap-2 text-xs text-chrome-muted">
                          <Check className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" style={{ color: meta.color }} />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>

                    {/* CTA */}
                    {isCurrent ? (
                      <div className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold"
                        style={{ background: `${meta.color}10`, color: meta.color, border: `1px solid ${meta.color}25` }}>
                        <BadgeCheck className="w-4 h-4" /> Current Plan
                      </div>
                    ) : plan.tier === 'free' ? (
                      <div className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold"
                        style={{ background: 'rgba(255,255,255,0.04)', color: '#8899b0', border: '1px solid rgba(255,255,255,0.07)' }}>
                        <Gift className="w-4 h-4" /> Always Free
                      </div>
                    ) : plan.tier === 'investor' ? (
                      <button className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-smooth"
                        style={{ background: `${meta.color}12`, color: meta.color, border: `1px solid ${meta.color}30` }}
                        onClick={() => handlePurchase(plan)}>
                        <Star className="w-4 h-4" /> Request Access
                      </button>
                    ) : plan.tier === 'enterprise' ? (
                      <button className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-smooth"
                        style={{ background: `${meta.color}12`, color: meta.color, border: `1px solid ${meta.color}30` }}
                        onClick={() => handlePurchase(plan)}>
                        <Building2 className="w-4 h-4" /> Contact Sales
                      </button>
                    ) : (
                      <button
                        className="flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-smooth disabled:opacity-50"
                        disabled={purchasing === plan.id}
                        style={{
                          background: `linear-gradient(135deg, ${meta.color} 0%, ${meta.color}cc 100%)`,
                          color: '#0a0b0f',
                          boxShadow: `0 0 16px ${meta.glow}`,
                        }}
                        onClick={() => handlePurchase(plan)}>
                        {purchasing === plan.id ? (
                          <><div className="w-4 h-4 border-2 border-graphite-200/30 border-t-graphite-200 rounded-full animate-spin" /> Processing...</>
                        ) : (
                          <><Apple className="w-4 h-4" /> Subscribe</>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Apple IAP disclosure */}
          <div className="glass-card p-5 flex items-start gap-4"
            style={{ borderLeft: '3px solid rgba(200,214,229,0.15)' }}>
            <Shield className="w-5 h-5 text-chrome-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs text-chrome-muted leading-relaxed space-y-1">
              <p><span className="text-chrome-200 font-semibold">Apple In-App Purchase:</span> Subscriptions are billed through your Apple ID and managed in your iOS device Settings. Apple processes all payments and retains a platform fee. Cancellations take effect at the end of the current billing period.</p>
              <p>Payment will be charged to your Apple ID account at confirmation of purchase. Subscriptions automatically renew unless cancelled at least 24 hours before the end of the current period.</p>
              <p className="flex items-center gap-3">
                <a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" className="text-cyan-500 hover:underline">Terms of Use</a>
                <a href="https://www.apple.com/legal/privacy/" className="text-cyan-500 hover:underline">Privacy Policy</a>
              </p>
            </div>
          </div>
        </>
      )}

      {/* History Tab */}
      {tab === 'history' && (
        <div className="space-y-3">
          {mockHistory.length === 0 && (
            <div className="glass-card p-10 text-center">
              <Clock className="w-10 h-10 text-chrome-muted mx-auto mb-3 opacity-30" />
              <p className="text-chrome-muted text-sm">No billing history yet.</p>
            </div>
          )}
          {mockHistory.map(ev => {
            const color = eventTypeColors[ev.event_type] ?? '#8899b0';
            return (
              <div key={ev.id} className="glass-card p-4 flex items-center gap-4 glass-card-hover">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: `${color}12`, border: `1px solid ${color}25` }}>
                  <Apple className="w-4 h-4" style={{ color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-chrome-200 capitalize">
                      {eventTypeLabels[ev.event_type] ?? ev.event_type}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{ background: `${color}10`, color }}>
                      {currentPlan?.name ?? 'Plan'}
                    </span>
                  </div>
                  <div className="text-xs text-chrome-500 mt-0.5 font-mono">{ev.apple_transaction_id}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="font-bold text-chrome-100">£{ev.amount}</div>
                  <div className="text-[10px] text-chrome-500">
                    {new Date(ev.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
