import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Gavel, Lock, Tag, ArrowRight, ShieldCheck, TrendingDown, Users } from 'lucide-react';
import api from '../services/api';
import Button from '../components/Button';
import ProjectCard from '../components/ProjectCard';
import AuctionTimer from '../components/AuctionTimer';
import AuctionTypeBadge from '../components/AuctionTypeBadge';

const Home = () => {
  const [featuredProjects, setFeaturedProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeaturedProjects = async () => {
      try {
        setLoading(true);
        const res = await api.get('/projects?sort=endingSoon');
        if (res.data && res.data.success) {
          setFeaturedProjects(res.data.projects || []);
        }
      } catch (err) {
        console.error('Error fetching featured projects for Home:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeaturedProjects();
  }, []);

  const spotlight = featuredProjects.find((p) => p.status === 'open') || featuredProjects[0];

  const auctionModes = [
    {
      icon: Gavel,
      title: 'Reverse Auctions',
      badge: 'Most Popular',
      desc: 'Freelancers compete openly by lowering their bids in real time. You see the lowest bid and fastest delivery.',
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10',
    },
    {
      icon: Lock,
      title: 'Sealed-Bid Tenders',
      badge: 'Private Quotes',
      desc: 'Competitor bid amounts stay hidden until you award the contract — ideal for confidential or high-value scopes.',
      accent: 'text-orange-600 dark:text-orange-400 bg-orange-500/10',
    },
    {
      icon: Tag,
      title: 'Fixed-Price Contracts',
      badge: 'Direct Hire',
      desc: 'Publish a set target budget and review tailored proposals from vetted specialists ready to start.',
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10',
    },
  ];

  return (
    <div className="pb-20 space-y-20 bg-[#FAF9F6] dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      {/* Asymmetric Editorial Split Hero */}
      <section className="border-b border-stone-200 dark:border-zinc-800 bg-gradient-to-br from-[#FAF9F6] via-stone-100/60 to-indigo-50/40 dark:from-zinc-950 dark:via-zinc-950 dark:to-indigo-950/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Editorial Column */}
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
                <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                Live Freelance Auction Exchange
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-zinc-950 dark:text-white leading-[1.08]">
                Where Talent Competes.{' '}
                <span className="text-indigo-600 dark:text-indigo-400">
                  You Win the Best Bid.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 max-w-xl leading-relaxed">
                Launch reverse auctions or sealed-bid tenders in seconds. Watch verified freelancers compete on price and delivery speed — all protected by PlayLance Escrow.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/projects">
                  <Button size="lg" variant="primary">
                    Explore Live Auctions
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link to="/post-project">
                  <Button size="lg" variant="outline">
                    Launch an Auction
                  </Button>
                </Link>
              </div>

              {/* 3 Crisp Metric Blocks */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-stone-200 dark:border-zinc-800 max-w-lg">
                <div>
                  <div className="text-2xl font-black text-zinc-950 dark:text-white">3 Modes</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Reverse, Sealed, Fixed</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">0% Fee</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Direct Bid Pricing</div>
                </div>
                <div>
                  <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">Escrow</div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Milestone Release</div>
                </div>
              </div>
            </div>

            {/* Right Featured Auction Spotlight Card */}
            <div className="lg:col-span-5">
              {spotlight ? (
                <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 shadow-xl shadow-stone-900/5 dark:shadow-black/40 p-6 sm:p-7 space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-widest text-orange-600 dark:text-orange-400">
                      Featured Auction
                    </span>
                    <AuctionTimer endDate={spotlight.biddingEndDate} status={spotlight.status} compact />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <AuctionTypeBadge type={spotlight.auctionType} compact />
                      <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                        {spotlight.category}
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-zinc-950 dark:text-white leading-snug">
                      {spotlight.title}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                      {spotlight.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-stone-100/80 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        {spotlight.currentLowestBid ? 'Current Lowest Bid' : 'Max Budget'}
                      </div>
                      <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-0.5">
                        ${(spotlight.currentLowestBid || spotlight.budget || 0).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        Competition
                      </div>
                      <div className="text-sm font-bold text-zinc-900 dark:text-white mt-1.5 inline-flex items-center gap-1">
                        <Users className="w-4 h-4 text-orange-500" />
                        {spotlight.bidCount || 0} Bids
                      </div>
                    </div>
                  </div>

                  <Link to={`/projects/${spotlight._id}`} className="block">
                    <Button variant="secondary" size="lg" className="w-full">
                      Enter Live Bid Room
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-8 text-center space-y-3">
                  <ShieldCheck className="w-10 h-10 text-indigo-600 mx-auto" />
                  <h3 className="font-black text-lg">Escrow-Protected Bidding</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Launch your first project auction to start receiving competitive bids.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Auction Formats Bento Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Auction Mechanics
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-950 dark:text-white mt-1">
              Three Ways to Run Your Project
            </h2>
          </div>
          <Link to="/projects" className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
            View all open listings →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {auctionModes.map((mode) => {
            const Icon = mode.icon;
            return (
              <div
                key={mode.title}
                className="rounded-2xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4 hover:border-indigo-500/40 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${mode.accent}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-stone-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                    {mode.badge}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-zinc-950 dark:text-white">{mode.title}</h3>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{mode.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Auctions Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-orange-600 dark:text-orange-400">
              Ending Soonest
            </span>
            <h2 className="text-2xl font-black text-zinc-950 dark:text-white mt-1">
              Active Auctions on the Floor
            </h2>
          </div>
          <Link to="/projects">
            <Button size="sm" variant="outline">Browse All</Button>
          </Link>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-zinc-500">Loading live auctions...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProjects.slice(0, 3).map((p) => (
              <ProjectCard key={p._id} project={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;
