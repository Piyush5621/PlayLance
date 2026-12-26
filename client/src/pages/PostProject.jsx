import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Gavel, Lock, Tag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Input from '../components/Input';
import Button from '../components/Button';

const AUCTION_TYPES = [
  {
    id: 'reverse-auction',
    title: 'Reverse Auction',
    desc: 'Open bidding where freelancers compete by lowering bids. Lowest bid stands out.',
    icon: Gavel,
  },
  {
    id: 'sealed-bid',
    title: 'Sealed Bid',
    desc: 'Competitor bid amounts stay hidden until you award the contract.',
    icon: Lock,
  },
  {
    id: 'fixed-price',
    title: 'Fixed Price',
    desc: 'Standard freelance listing with a set target budget and proposals.',
    icon: Tag,
  },
];

const getDefaultBiddingEnd = () => {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 16);
};

const PostProject = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    skills: '',
    budget: '',
    deadline: '',
    auctionType: 'reverse-auction',
    biddingEndDate: getDefaultBiddingEnd(),
    minBidIncrement: '10',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const categories = [
    'Web Development',
    'Mobile Apps',
    'UI/UX Design',
    'DevOps & Cloud',
    'AI & Machine Learning',
    'Content Writing',
    'Digital Marketing',
  ];

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (error) setError(null);
  };

  const isFreelancer = user?.role === 'freelancer';

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isFreelancer) {
      toast.error('Only clients can post projects.');
      setError('Access denied. Only client accounts are permitted to post projects.');
      return;
    }

    if (!formData.title.trim()) return setError('Project title is required.');
    if (!formData.description.trim()) return setError('Project description is required.');

    const numBudget = Number(formData.budget);
    if (isNaN(numBudget) || numBudget <= 0) {
      return setError('Max budget must be a number greater than 0.');
    }

    if (!formData.deadline) return setError('Project deadline date is required.');
    const deadlineDate = new Date(formData.deadline);
    if (isNaN(deadlineDate.getTime())) return setError('Please select a valid deadline date.');

    const biddingEnd = formData.biddingEndDate ? new Date(formData.biddingEndDate) : null;
    if (!biddingEnd || isNaN(biddingEnd.getTime())) {
      return setError('Please select a valid auction end date & time.');
    }

    const skillsArray = formData.skills
      ? formData.skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

    const payload = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category.trim(),
      skills: skillsArray,
      budget: numBudget,
      deadline: deadlineDate.toISOString(),
      auctionType: formData.auctionType,
      biddingEndDate: biddingEnd.toISOString(),
      minBidIncrement: Number(formData.minBidIncrement) || 5,
    };

    try {
      setLoading(true);
      setError(null);
      const response = await api.post('/projects', payload);
      if (response.data && response.data.success) {
        toast.success('Project auction launched!');
        navigate(`/projects/${response.data.project._id}`);
      } else {
        setError(response.data?.message || 'Failed to post project.');
      }
    } catch (err) {
      console.error('Error posting project:', err);
      const msg = err.response?.data?.message || 'Failed to post project. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Launch a Project Auction
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Choose your auction format, set a max budget, and let verified PlayLance freelancers compete.
        </p>
      </div>

      {isFreelancer && (
        <div className="p-4 rounded-xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-sm font-semibold flex items-center gap-2">
          <span>⚠️</span>
          <span>You are logged in as a <strong>Freelancer</strong>. Only client accounts can launch project auctions.</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-sm font-medium">
          {error}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-10 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Auction Type Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Auction Type <span className="text-emerald-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {AUCTION_TYPES.map((type) => {
                const Icon = type.icon;
                const active = formData.auctionType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    disabled={isFreelancer || loading}
                    onClick={() => setFormData({ ...formData, auctionType: type.id })}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
                      <Icon className={`w-4 h-4 ${active ? 'text-emerald-500' : 'text-slate-400'}`} />
                      {type.title}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      {type.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <Input
            label="Project Title"
            id="title"
            name="title"
            required
            placeholder="e.g. Build a Responsive E-Commerce Web App with React & Node.js"
            value={formData.title}
            onChange={handleChange}
            disabled={isFreelancer || loading}
          />

          <div className="space-y-1.5">
            <label htmlFor="category" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Project Category <span className="text-emerald-500">*</span>
            </label>
            <select
              id="category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              disabled={isFreelancer || loading}
              className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium cursor-pointer"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="description" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Detailed Scope &amp; Deliverables <span className="text-emerald-500">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              required
              disabled={isFreelancer || loading}
              placeholder="Outline deliverables, tech stack, milestones, and acceptance criteria..."
              value={formData.description}
              onChange={handleChange}
              className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium"
            />
          </div>

          <Input
            label="Required Skills"
            id="skills"
            name="skills"
            required
            placeholder="e.g. React, Node.js, Express, MongoDB, Tailwind CSS"
            value={formData.skills}
            onChange={handleChange}
            helperText="Separate multiple skills with commas."
            disabled={isFreelancer || loading}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Input
              label="Max Budget ($ USD)"
              id="budget"
              name="budget"
              type="number"
              min="1"
              required
              placeholder="e.g. 2500"
              value={formData.budget}
              onChange={handleChange}
              helperText="Ceiling price — freelancers can bid at or below this."
              disabled={isFreelancer || loading}
            />

            <Input
              label="Min Bid Step ($ USD)"
              id="minBidIncrement"
              name="minBidIncrement"
              type="number"
              min="1"
              value={formData.minBidIncrement}
              onChange={handleChange}
              helperText="Suggested minimum step between competitive bids."
              disabled={isFreelancer || loading}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="biddingEndDate" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Bidding Closes At <span className="text-emerald-500">*</span>
              </label>
              <input
                type="datetime-local"
                id="biddingEndDate"
                name="biddingEndDate"
                required
                value={formData.biddingEndDate}
                onChange={handleChange}
                disabled={isFreelancer || loading}
                className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium"
              />
            </div>

            <div>
              <label htmlFor="deadline" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Project Delivery Deadline <span className="text-emerald-500">*</span>
              </label>
              <input
                type="date"
                id="deadline"
                name="deadline"
                required
                value={formData.deadline}
                onChange={handleChange}
                disabled={isFreelancer || loading}
                className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-medium"
              />
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-4">
            <Button variant="outline" size="md" type="button" onClick={() => navigate('/projects')} disabled={loading}>
              Cancel
            </Button>
            <Button variant="primary" size="md" type="submit" disabled={isFreelancer || loading}>
              {loading ? 'Launching Auction...' : 'Launch Project Auction'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostProject;
