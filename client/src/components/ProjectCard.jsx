import React from 'react';
import { Link } from 'react-router-dom';
import { Users, TrendingDown, ArrowUpRight } from 'lucide-react';
import Button from './Button';
import AuctionTimer from './AuctionTimer';
import AuctionTypeBadge from './AuctionTypeBadge';

const ProjectCard = ({ project, layout = 'grid' }) => {
  if (!project) return null;

  const {
    _id,
    id,
    title,
    description,
    category,
    skills = [],
    budget,
    auctionType = 'reverse-auction',
    biddingEndDate,
    currentLowestBid,
    bidCount,
    applications = [],
    deadline,
    client,
    status = 'open',
  } = project;

  const projectId = _id || id;
  const totalBids = typeof bidCount === 'number' ? bidCount : applications.length;
  const hasLowestBid =
    auctionType !== 'sealed-bid' &&
    typeof currentLowestBid === 'number' &&
    currentLowestBid > 0;

  const savingsPct =
    hasLowestBid && budget > 0 && currentLowestBid < budget
      ? Math.round(((budget - currentLowestBid) / budget) * 100)
      : 0;

  const ratioPct =
    hasLowestBid && budget > 0
      ? Math.min(100, Math.max(10, Math.round((currentLowestBid / budget) * 100)))
      : 100;

  const clientName =
    typeof client === 'object' && client !== null
      ? client.name || client.email || 'Client'
      : client || 'Client';

  const formattedDeadline = deadline
    ? new Date(deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : 'Flexible';

  if (layout === 'list') {
    return (
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 hover:border-indigo-500/50 transition-all p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <AuctionTypeBadge type={auctionType} compact />
            <AuctionTimer endDate={biddingEndDate} status={status} compact />
            <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
              {category}
            </span>
          </div>
          <Link to={`/projects/${projectId}`}>
            <h3 className="text-base font-extrabold text-zinc-950 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 truncate">
              {title}
            </h3>
          </Link>
          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span>By <strong className="text-zinc-800 dark:text-zinc-200">{clientName}</strong></span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-orange-500" /> {totalBids} bids
            </span>
            <span>•</span>
            <span>Due {formattedDeadline}</span>
          </div>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-stone-200 dark:border-zinc-800">
          <div className="text-left md:text-right">
            <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              {hasLowestBid ? 'Lowest Bid' : 'Max Budget'}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-black text-indigo-600 dark:text-indigo-400">
                ${(hasLowestBid ? currentLowestBid : budget || 0).toLocaleString()}
              </span>
              {savingsPct > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  -{savingsPct}%
                </span>
              )}
            </div>
          </div>
          <Link to={`/projects/${projectId}`}>
            <Button size="sm" variant="secondary">
              {status === 'open' ? 'Bid' : 'Open'} <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-xs">
      {/* Top Auction Strip */}
      <div className="px-5 py-3 bg-stone-50 dark:bg-zinc-950/70 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between gap-2">
        <AuctionTypeBadge type={auctionType} compact />
        <AuctionTimer endDate={biddingEndDate} status={status} compact />
      </div>

      {/* Main Content */}
      <div className="p-5 space-y-3.5 flex-1">
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold">
          <span>{category || 'General'}</span>
          <span className="inline-flex items-center gap-1 font-bold text-zinc-700 dark:text-zinc-300">
            <Users className="w-3.5 h-3.5 text-orange-500" />
            {totalBids} {totalBids === 1 ? 'bid' : 'bids'}
          </span>
        </div>

        <Link to={`/projects/${projectId}`} className="block group">
          <h3 className="text-lg font-black text-zinc-950 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2 leading-snug">
            {title}
          </h3>
        </Link>

        <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
          {description}
        </p>

        {skills && skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {skills.slice(0, 3).map((skill, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-stone-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
              >
                {typeof skill === 'string' ? skill : String(skill)}
              </span>
            ))}
            {skills.length > 3 && (
              <span className="text-[11px] font-semibold text-zinc-400">+{skills.length - 3}</span>
            )}
          </div>
        )}
      </div>

      {/* Bid Comparison Meter & Footer */}
      <div className="px-5 py-4 bg-stone-50/60 dark:bg-zinc-950/40 border-t border-stone-200 dark:border-zinc-800 space-y-3">
        <div className="space-y-1.5">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {hasLowestBid ? 'Current Lowest Bid' : 'Max Budget'}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                  ${(hasLowestBid ? currentLowestBid : budget || 0).toLocaleString()}
                </span>
                {hasLowestBid && (
                  <span className="text-xs text-zinc-400 line-through">
                    ${(budget || 0).toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            {savingsPct > 0 ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <TrendingDown className="w-3 h-3" /> {savingsPct}% below cap
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-zinc-500">Due {formattedDeadline}</span>
            )}
          </div>

          {hasLowestBid && (
            <div className="w-full h-1.5 rounded-full bg-stone-200 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-600"
                style={{ width: `${ratioPct}%` }}
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
            By <strong className="text-zinc-800 dark:text-zinc-200">{clientName}</strong>
          </span>
          <Link to={`/projects/${projectId}`}>
            <Button size="sm" variant="secondary">
              {status === 'open' ? 'Enter Bid Room' : 'View Room'}
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
