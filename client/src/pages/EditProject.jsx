import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import Input from '../components/Input';
import Button from '../components/Button';

const EditProject = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    skills: '',
    budget: '',
    deadline: '',
    auctionType: 'reverse-auction',
    biddingEndDate: '',
    minBidIncrement: '5',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const categories = [
    'Web Development',
    'Mobile Apps',
    'UI/UX Design',
    'DevOps & Cloud',
    'AI & Machine Learning',
    'Content Writing',
    'Digital Marketing',
  ];

  useEffect(() => {
    const fetchProject = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/projects/${id}`);
        if (res.data?.success && res.data.project) {
          const p = res.data.project;
          setFormData({
            title: p.title || '',
            description: p.description || '',
            category: p.category || 'Web Development',
            skills: Array.isArray(p.skills) ? p.skills.join(', ') : '',
            budget: p.budget || '',
            deadline: p.deadline ? new Date(p.deadline).toISOString().slice(0, 10) : '',
            auctionType: p.auctionType || 'reverse-auction',
            biddingEndDate: p.biddingEndDate
              ? new Date(p.biddingEndDate).toISOString().slice(0, 16)
              : '',
            minBidIncrement: p.minBidIncrement || '5',
          });
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load project');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchProject();
  }, [id]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        skills: formData.skills.split(',').map((s) => s.trim()).filter(Boolean),
        budget: Number(formData.budget),
        deadline: new Date(formData.deadline).toISOString(),
        auctionType: formData.auctionType,
        minBidIncrement: Number(formData.minBidIncrement) || 5,
      };
      if (formData.biddingEndDate) {
        payload.biddingEndDate = new Date(formData.biddingEndDate).toISOString();
      }
      const res = await api.put(`/projects/${id}`, payload);
      if (res.data?.success) {
        toast.success('Project updated successfully!');
        navigate(`/projects/${id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update project');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-600 dark:text-slate-400">
        Loading project details...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          Edit Project Auction
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Update the scope, auction settings, or budget for this PlayLance listing.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-10 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Input label="Project Title" id="title" name="title" required value={formData.title} onChange={handleChange} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label htmlFor="category" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Project Category
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-medium"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auctionType" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Auction Type
              </label>
              <select
                id="auctionType"
                name="auctionType"
                value={formData.auctionType}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-medium"
              >
                <option value="reverse-auction">Reverse Auction</option>
                <option value="sealed-bid">Sealed Bid</option>
                <option value="fixed-price">Fixed Price</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="description" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Detailed Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              required
              value={formData.description}
              onChange={handleChange}
              className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-medium"
            />
          </div>

          <Input label="Required Skills (comma-separated)" id="skills" name="skills" value={formData.skills} onChange={handleChange} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <Input label="Max Budget ($)" id="budget" name="budget" type="number" min="1" required value={formData.budget} onChange={handleChange} />
            <Input label="Min Bid Step ($)" id="minBidIncrement" name="minBidIncrement" type="number" min="1" value={formData.minBidIncrement} onChange={handleChange} />
            <div>
              <label htmlFor="deadline" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Delivery Deadline
              </label>
              <input
                type="date"
                id="deadline"
                name="deadline"
                required
                value={formData.deadline}
                onChange={handleChange}
                className="block w-full rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-medium"
              />
            </div>
          </div>

          <div>
            <label htmlFor="biddingEndDate" className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Bidding Closes At
            </label>
            <input
              type="datetime-local"
              id="biddingEndDate"
              name="biddingEndDate"
              value={formData.biddingEndDate}
              onChange={handleChange}
              className="block w-full sm:w-1/2 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 px-3.5 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-medium"
            />
          </div>

          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-4">
            <Button variant="outline" size="md" type="button" onClick={() => navigate(`/projects/${id}`)}>
              Cancel
            </Button>
            <Button variant="primary" size="md" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProject;
