import React from 'react';
import { Link } from 'react-router-dom';
import { Users, TrendingDown } from 'lucide-react';
import Button from './Button';
import AuctionTimer from './AuctionTimer';
import AuctionTypeBadge from './AuctionTypeBadge';

const ProjectCard = ({ project }) => {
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

  const formatValidDate = (dateVal, fallback = 'No deadline') => {
    if (!dateVal) return fallback;
    const dateObj = new Date(dateVal);
    if (isNaN(dateObj.getTime())) return fallback;
    return dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const clientName =
    typeof client === 'object' && client !== null
      ? client.name || client.email || 'Client'
      : client || 'Client';

  const getStatusBadge = (st) => {
    const s = (st || 'open').toLowerCase();
    if (s === 'open') return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30';
    if (s === 'in-progress') return 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30';
    if (s === 'completed') return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30';
    return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30';
  };

  return (
    <div className="spotlight-card rounded-2xl p-6 flex flex-col justify-between group bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 dark:hover:border-emerald-500/40 transition-all duration-200 shadow-xs dark:shadow-none">
      <div>
        {/* Top Badges Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <AuctionTypeBadge type={auctionType} compact />
            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              {category || 'General'}
            </span>
          </div>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider border ${getStatusBadge(
              status
            )}`}
          >
            {status}
          </span>
        </div>

        {/* Countdown + Bid Count Bar */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <AuctionTimer endDate={biddingEndDate} status={status} compact />
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-400">
            <Users className="w-3.5 h-3.5 text-cyan-500" />
            {totalBids} {totalBids === 1 ? 'bid' : 'bids'}
          </span>
        </div>

        {/* Title & Description */}
        <Link to={`/projects/${projectId}`}>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug">
            {title}
          </h3>
        </Link>

        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
          {description}
        </p>

        {/* Skills */}
        {skills && skills.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {skills.slice(0, 4).map((skill, index) => (
              <span
                key={index}
                className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
              >
                {typeof skill === 'string' ? skill : String(skill)}
              </span>
            ))}
            {skills.length > 4 && (
              <span className="px-2 py-0.5 rounded-lg text-xs font-semibold text-slate-500 dark:text-slate-400">
                +{skills.length - 4}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Pricing & CTA Footer */}
      <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
              {hasLowestBid ? 'Current Lowest Bid' : 'Max Budget'}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                ${(hasLowestBid ? currentLowestBid : budget || 0).toLocaleString()}
              </span>
              {hasLowestBid && (
                <span className="text-xs text-slate-400 line-through font-medium">
                  ${(budget || 0).toLocaleString()}
                </span>
              )}
              {savingsPct > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <TrendingDown className="w-3 h-3" />
                  -{savingsPct}%
                </span>
              )}
            </div>
          </div>

          <Link to={`/projects/${projectId}`}>
            <Button size="sm" variant="primary">
              {status === 'open' ? 'Place Bid' : 'View Room'}
            </Button>
          </Link>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
          <span>
            Due {formatValidDate(deadline)}
          </span>
          <span>
            By <strong className="text-slate-700 dark:text-slate-300">{clientName}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
