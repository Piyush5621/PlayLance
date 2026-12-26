import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Gavel, LayoutGrid, List, RotateCcw } from 'lucide-react';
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
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'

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
      setError(err.response?.data?.message || 'Failed to fetch projects.');
    } finally {
      setLoading(false);
    }
  }, [sortBy]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const availableCategories = ['All', ...new Set(projects.map((p) => p.category).filter(Boolean))];
  const statuses = ['All', 'open', 'in-progress', 'completed', 'cancelled'];
  const auctionTabs = [
    { value: 'All', label: 'All' },
    { value: 'reverse-auction', label: 'Reverse' },
    { value: 'sealed-bid', label: 'Sealed' },
    { value: 'fixed-price', label: 'Fixed' },
  ];

  const filteredProjects = projects.filter((project) => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !term ||
      (project.title && project.title.toLowerCase().includes(term)) ||
      (project.description && project.description.toLowerCase().includes(term)) ||
      (Array.isArray(project.skills) && project.skills.some((s) => s.toLowerCase().includes(term)));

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

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('All');
    setSelectedStatus('All');
    setSelectedAuctionType('All');
    setSortBy('newest');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Workbench Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200 dark:border-zinc-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            <Gavel className="w-3.5 h-3.5" />
            Auction Marketplace
          </div>
          <h1 className="text-3xl font-black text-zinc-950 dark:text-white tracking-tight mt-1">
            Live Projects &amp; Tenders
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-zinc-900 text-white dark:bg-indigo-600'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-zinc-900 text-white dark:bg-indigo-600'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
              title="Compact List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {user?.role !== 'freelancer' && (
            <Link to="/post-project">
              <Button size="sm" variant="primary">+ Launch Auction</Button>
            </Link>
          )}
        </div>
      </div>

      {/* 2-Column Marketplace Workbench */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Sticky Filter Rail */}
        <aside className="w-full lg:w-72 shrink-0 bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 rounded-2xl p-5 space-y-5 lg:sticky lg:top-28">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-zinc-800 dark:text-zinc-200">
              Filter Floor
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          <Input
            id="search"
            name="search"
            placeholder="Search title, skill..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-zinc-400" />}
          />

          {/* Auction Type Segmented Pills */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Auction Mode
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {auctionTabs.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setSelectedAuctionType(t.value)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold border transition-all ${
                    selectedAuctionType === t.value
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-stone-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-stone-200 dark:border-zinc-800 hover:border-indigo-400'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white p-2.5 font-medium"
            >
              {availableCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white p-2.5 capitalize font-medium"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Sort Order
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full text-sm rounded-lg border border-stone-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white p-2.5 font-medium"
            >
              <option value="newest">Newest First</option>
              <option value="endingSoon">Ending Soonest</option>
              <option value="lowestBid">Lowest Current Bid</option>
              <option value="mostBids">Most Competitive</option>
              <option value="highestBudget">Highest Max Budget</option>
            </select>
          </div>
        </aside>

        {/* Right Main Feed */}
        <div className="flex-1 min-w-0 space-y-4 w-full">
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold">
            <span>
              Showing <strong className="text-zinc-900 dark:text-white">{filteredProjects.length}</strong> of {projects.length} auctions
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-zinc-500 font-medium">Loading auction floor...</div>
          ) : error ? (
            <div className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-center space-y-3">
              <p className="font-semibold">{error}</p>
              <Button variant="outline" size="sm" onClick={fetchProjects}>Retry</Button>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="p-12 bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200 dark:border-zinc-800 text-center space-y-3">
              <p className="text-lg font-bold">No matching auctions found.</p>
              <Button variant="outline" size="sm" onClick={resetFilters}>Clear Filters</Button>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 md:grid-cols-2 gap-5'
                  : 'flex flex-col gap-3.5'
              }
            >
              {filteredProjects.map((project) => (
                <ProjectCard
                  key={project._id || project.id}
                  project={project}
                  layout={viewMode}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Projects;
