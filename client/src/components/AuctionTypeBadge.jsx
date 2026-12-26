import React from 'react';
import { Gavel, Lock, Tag } from 'lucide-react';

const AUCTION_CONFIG = {
  'reverse-auction': {
    label: 'Reverse Auction',
    short: 'Reverse Bid',
    icon: Gavel,
    classes:
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  },
  'sealed-bid': {
    label: 'Sealed Bid',
    short: 'Sealed Bid',
    icon: Lock,
    classes:
      'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30',
  },
  'fixed-price': {
    label: 'Fixed Price',
    short: 'Fixed Price',
    icon: Tag,
    classes:
      'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-400/30 dark:border-slate-600',
  },
};

const AuctionTypeBadge = ({ type = 'reverse-auction', compact = false }) => {
  const cfg = AUCTION_CONFIG[type] || AUCTION_CONFIG['reverse-auction'];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wide border ${cfg.classes}`}
    >
      <Icon className="w-3 h-3" />
      {compact ? cfg.short : cfg.label}
    </span>
  );
};

export default AuctionTypeBadge;
