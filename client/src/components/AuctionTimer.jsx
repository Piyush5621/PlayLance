import React, { useState, useEffect } from 'react';
import { Clock, AlertCircle } from 'lucide-react';

const formatTimeRemaining = (endDate) => {
  if (!endDate) return { label: 'Open', expired: false, urgent: false };
  const end = new Date(endDate).getTime();
  if (isNaN(end)) return { label: 'Open', expired: false, urgent: false };

  const diff = end - Date.now();
  if (diff <= 0) {
    return { label: 'Bidding Closed', expired: true, urgent: false };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);

  const urgent = diff < 24 * 60 * 60 * 1000;

  if (days > 0) {
    return { label: `${days}d ${hours}h left`, expired: false, urgent };
  }
  if (hours > 0) {
    return { label: `${hours}h ${mins}m left`, expired: false, urgent: true };
  }
  return { label: `${mins}m ${secs}s left`, expired: false, urgent: true };
};

const AuctionTimer = ({ endDate, status = 'open', compact = false }) => {
  const [timeState, setTimeState] = useState(() => formatTimeRemaining(endDate));

  useEffect(() => {
    setTimeState(formatTimeRemaining(endDate));
    if (!endDate || status !== 'open') return;

    const interval = setInterval(() => {
      setTimeState(formatTimeRemaining(endDate));
    }, 1000);

    return () => clearInterval(interval);
  }, [endDate, status]);

  if (status !== 'open') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
        <Clock className="w-3 h-3" />
        {status === 'in-progress' ? 'Awarded' : status === 'completed' ? 'Completed' : 'Closed'}
      </span>
    );
  }

  if (timeState.expired) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30">
        <AlertCircle className="w-3 h-3" />
        {timeState.label}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
        timeState.urgent
          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 animate-pulse'
          : 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30'
      }`}
    >
      <Clock className="w-3 h-3" />
      {compact ? timeState.label : `Ends in ${timeState.label}`}
    </span>
  );
};

export default AuctionTimer;
