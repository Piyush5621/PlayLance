import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Gavel, SlidersHorizontal } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProjectCard from '../components/ProjectCard';
import Input from '../components/Input';
import Button from '../components/Button';

const Projects = () => {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedAuctionType, setSelectedAuctionType] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {};
      if (sortBy !== 'newest') params.sort = sortBy;
      const response = await api.get('/projects', { params });
      if (response.data && response.data.success) {
        setProjects(response.data.projects || []);
      } else {
        setProjects([]);
      }
    } catch (err) {
      console.error('Error fetching projects:', err);
      setError(err.response?.data?.message || 'Failed to fetch projects. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [sortBy]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const availableCategories = ['All', ...new Set(projects.map((p) => p.category).filter(Boolean))];
  const statuses = ['All', 'open', 'in-progress', 'completed', 'cancelled'];
  const auctionTypes = [
    { value: 'All', label: 'All Auction Types' },
    { value: 'reverse-auction', label: 'Reverse Auction' },
    { value: 'sealed-bid', label: 'Sealed Bid' },
    { value: 'fixed-price', label: 'Fixed Price' },
  ];

  const filteredProjects = projects.filter((project) => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !term ||
      (project.title && project.title.toLowerCase().includes(term)) ||
      (project.description && project.description.toLowerCase().includes(term)) ||
      (Array.isArray(project.skills) &&
        project.skills.some((s) => s.toLowerCase().includes(term)));

    const matchesCategory =
      selectedCategory === 'All' ||
      (project.category && project.category.toLowerCase() === selectedCategory.toLowerCase());

    const matchesStatus =
      selectedStatus === 'All' ||
      (project.status && project.status.toLowerCase() === selectedStatus.toLowerCase());

    const matchesAuctionType =
      selectedAuctionType === 'All' ||
      (project.auctionType || 'reverse-auction') === selectedAuctionType;

    return matchesSearch && matchesCategory && matchesStatus && matchesAuctionType;
  });

  const openAuctionsCount = projects.filter((p) => p.status === 'open').length;
  const totalBidsCount = projects.reduce((sum, p) => sum + (p.bidCount || p.applications?.length || 0), 0);

  return (
    <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mb-2">
            <Gavel className="w-3.5 h-3.5" />
            Live Project Auctions
          </div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Browse Auctions &amp; Projects
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compete in reverse auctions, submit sealed proposals, and work with PlayLance Escrow protection.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold">
            <span className="text-emerald-600 dark:text-emerald-400">{openAuctionsCount}</span> Open Auctions
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold">
            <span className="text-cyan-600 dark:text-cyan-400">{totalBidsCount}</span> Active Bids
          </div>
          {user?.role !== 'freelancer' && (
            <Link to="/post-project">
              <Button size="sm" variant="primary">+ Launch Auction</Button>
            </Link>
          )}
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <Input
              id="search"
              name="search"
              placeholder="Search by project title, description, or skill (e.g. React, Python)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              leftIcon={<Search className="w-5 h-5 text-slate-400 dark:text-slate-500" />}
            />
          </div>
          {searchTerm && (
            <Button variant="outline" size="md" onClick={() => setSearchTerm('')} className="shrink-0">
              Clear
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-3 border-t border-slate-200 dark:border-slate-800">
          {/* Auction Type */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Auction Type
            </label>
            <select
              value={selectedAuctionType}
              onChange={(e) => setSelectedAuctionType(e.target.value)}
              className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-2.5 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium cursor-pointer"
            >
              {auctionTypes.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-2.5 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium cursor-pointer"
            >
              {availableCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-2.5 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 capitalize font-medium cursor-pointer"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div>
            <label className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Sort By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-2.5 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="endingSoon">Ending Soonest</option>
              <option value="lowestBid">Lowest Current Bid</option>
              <option value="mostBids">Most Competitive (Most Bids)</option>
              <option value="highestBudget">Highest Max Budget</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results State */}
      {loading ? (
        <div className="p-12 text-center text-slate-600 dark:text-slate-400 font-medium">
          Loading live auctions from PlayLance...
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-center space-y-3">
          <p className="font-semibold">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchProjects}>Retry</Button>
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="p-12 bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 text-center space-y-3 shadow-xs">
          <div className="text-3xl">🔨</div>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            No matching auctions found.
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
            {projects.length === 0
              ? 'Check back later or launch a new project auction.'
              : 'Try adjusting your search or filter criteria.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>
              Showing <strong className="text-slate-900 dark:text-white">{filteredProjects.length}</strong> of {projects.length} listing(s)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <ProjectCard key={project._id || project.id} project={project} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default Projects;
