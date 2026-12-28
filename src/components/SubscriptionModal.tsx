import { useState } from 'react';
import { Check, Crown, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { SubscriptionState } from '../types';

interface SubscriptionModalProps {
  subscription: SubscriptionState;
  onSelectPlan: (plan: 'monthly' | 'annual' | 'lifetime') => void;
  onClose: () => void;
}

const PLANS: Array<{
  id: 'monthly' | 'annual' | 'lifetime';
  name: string;
  price: string;
  cadence: string;
  badge?: string;
  note: string;
}> = [
  {
    id: 'monthly',
    name: 'Monthly Pro',
    price: '$14.99',
    cadence: '/ month',
    note: 'Cancel anytime. Full access to camps, 3D Coach & Leagues.',
  },
  {
    id: 'annual',
    name: 'Annual Pro',
    price: '$89.99',
    cadence: '/ year ($7.50/mo)',
    badge: 'Best Value · Save 50%',
    note: 'Includes 7-day free trial before first annual renewal.',
  },
  {
    id: 'lifetime',
    name: 'Corner Founder',
    price: '$199',
    cadence: 'one-time',
    badge: 'Limited',
    note: 'Unlimited camps & future features — pay once, train forever.',
  },
];

const PERKS = [
  'Personalized 30-day adaptive AI fight camps (with recovery weeks)',
  'Real-time 3D boxer coach with Teach Mode, angles & muscle highlights',
  'On-device Form Review with timestamp-pinned coach notes (100% private)',
  'City, Friends & World weekly leagues + Crew creation & invite links',
  'Full XP, Tier ladder, Personal Bests, Streaks & Badges',
  'Equipment-free workouts from Light to Beast pace',
];

export function SubscriptionModal({
  subscription,
  onSelectPlan,
  onClose,
}: SubscriptionModalProps) {
  const [selected, setSelected] = useState<'monthly' | 'annual' | 'lifetime'>(
    subscription.plan ?? 'annual'
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="glass-panel relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#F5B942]/25 p-6 shadow-2xl md:p-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white"
          aria-label="Close Pro modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F5B942]/35 bg-[#F5B942]/12 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F5B942]">
          <Crown className="h-3.5 w-3.5" /> BoxMaxxing Pro
        </div>

        <h2 className="mt-3 font-display text-4xl font-extrabold uppercase text-white">
          Train like a contender.
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          BoxMaxxing requires an active BoxMaxxing Pro subscription to train. Demo preview mode is currently active so you can test every feature with no charge.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">
          {PLANS.map((p) => {
            const active = selected === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setSelected(p.id)}
                className={`relative flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[#F5B942] bg-[#F5B942]/12 shadow-lg shadow-[#F5B942]/10'
                    : 'border-white/10 bg-black/30 hover:border-white/25'
                }`}
              >
                {p.badge && (
                  <span className="mb-2 inline-block self-start rounded-full bg-[#F5B942] px-2 py-0.5 text-[10px] font-extrabold uppercase text-black">
                    {p.badge}
                  </span>
                )}
                <div>
                  <div className="font-display text-xl font-extrabold uppercase text-white">
                    {p.name}
                  </div>
                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="font-mono-num text-2xl font-extrabold text-white">{p.price}</span>
                  </div>
                  <div className="text-[11px] font-medium text-zinc-400">{p.cadence}</div>
                </div>
                <p className="mt-3 text-[11px] leading-snug text-zinc-400">{p.note}</p>
              </button>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl border border-white/8 bg-black/30 p-4">
          <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-zinc-300">
            Included with BoxMaxxing Pro
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {PERKS.map((perk) => (
              <div key={perk} className="flex items-start gap-2 text-xs text-zinc-300">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" />
                <span>{perk}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            onClick={() => {
              onSelectPlan(selected);
              onClose();
            }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F5B942] to-[#FF9F1C] py-3.5 text-sm font-extrabold uppercase tracking-wider text-black shadow-lg shadow-[#F5B942]/25 transition hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" />
            {selected === 'annual' ? 'Activate 7-Day Free Trial (Demo)' : `Select ${selected === 'lifetime' ? 'Founder' : 'Monthly'} (Demo)`}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
          <span>No real card charged in this web preview · Cancel or switch plans anytime.</span>
        </div>
      </div>
    </div>
  );
}
