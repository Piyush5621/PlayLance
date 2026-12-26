import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Gavel,
  Trophy,
  Clock,
  MessageSquare,
  CheckCircle2,
  ShieldCheck,
  TrendingDown,
  Lock,
  Star,
  Edit3,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api, { getProjectBids, updateBid } from '../services/api';
import Button from '../components/Button';
import AuctionTimer from '../components/AuctionTimer';
import AuctionTypeBadge from '../components/AuctionTypeBadge';

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Freelancer bid state
  const [myBid, setMyBid] = useState(null);
  const [showBidModal, setShowBidModal] = useState(false);
  const [bidAmountInput, setBidAmountInput] = useState('');
  const [deliveryDaysInput, setDeliveryDaysInput] = useState('7');
  const [proposalInput, setProposalInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Client award / payment / completion state
  const [awardingId, setAwardingId] = useState(null);
  const [paying, setPaying] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completing, setCompleting] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState([]);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const currentUserId = String(user?.id || user?._id || '');

  const fetchAll = useCallback(
    async (silent = false) => {
      if (!id) return;
      try {
        if (!silent) setLoading(true);
        setError(null);

        const [projRes, bidsRes, revRes] = await Promise.all([
          api.get(`/projects/${id}`),
          getProjectBids(id).catch(() => ({ data: { bids: [] } })),
          api.get(`/reviews/project/${id}`).catch(() => ({ data: { reviews: [] } })),
        ]);

        if (projRes.data?.success) {
          const projData = projRes.data.project;
          setProject(projData);
          if (!silent && projData.budget && !bidAmountInput) {
            const suggested = projData.currentLowestBid
              ? Math.max(1, projData.currentLowestBid - (projData.minBidIncrement || 5))
              : projData.budget;
            setBidAmountInput(String(suggested));
          }
        } else {
          setError('Project not found.');
        }

        if (bidsRes.data?.bids) {
          setLeaderboard(bidsRes.data.bids);
        }

        if (revRes.data?.reviews) {
          setReviews(revRes.data.reviews);
        }

        if (user && user.role === 'freelancer') {
          const myRes = await api.get('/applications/my').catch(() => null);
          if (myRes?.data?.success) {
            const found = (myRes.data.applications || []).find((app) => {
              const pId = typeof app.project === 'object' ? app.project?._id : app.project;
              return String(pId) === String(id);
            });
            setMyBid(found || null);
            if (found && !silent) {
              setBidAmountInput(String(found.bidAmount));
              setDeliveryDaysInput(String(found.deliveryDays || 7));
              setProposalInput(found.proposal || '');
            }
          }
        }
      } catch (err) {
        if (!silent) {
          setError(err.response?.data?.message || 'Failed to load project details.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id, user]
  );

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  // Poll live bids every 8s while auction is open
  useEffect(() => {
    if (!project || project.status !== 'open') return;
    const timer = setInterval(() => {
      fetchAll(true);
    }, 8000);
    return () => clearInterval(timer);
  }, [project?.status, fetchAll]);

  const handleOpenBidModal = () => {
    if (!user) {
      toast.error('Please sign in to place a bid.');
      navigate('/login');
      return;
    }
    if (user.role !== 'freelancer') {
      toast.error('Only freelancer accounts can place bids.');
      return;
    }
    if (myBid) {
      setBidAmountInput(String(myBid.bidAmount));
      setDeliveryDaysInput(String(myBid.deliveryDays || 7));
      setProposalInput(myBid.proposal || '');
    } else if (project) {
      const suggested = project.currentLowestBid
        ? Math.max(1, project.currentLowestBid - (project.minBidIncrement || 5))
        : project.budget;
      setBidAmountInput(String(suggested));
    }
    setShowBidModal(true);
  };

  const handleBidSubmit = async (e) => {
    e.preventDefault();
    const numBid = Number(bidAmountInput);
    const numDays = Number(deliveryDaysInput) || 7;

    if (isNaN(numBid) || numBid <= 0) {
      return toast.error('Bid amount must be greater than 0.');
    }
    if (project?.budget && numBid > project.budget) {
      return toast.error(`Bid cannot exceed max budget ($${project.budget}).`);
    }
    if (!proposalInput.trim()) {
      return toast.error('Please include a brief proposal.');
    }

    try {
      setSubmitting(true);
      if (myBid) {
        const res = await updateBid(myBid._id, {
          bidAmount: numBid,
          deliveryDays: numDays,
          proposal: proposalInput.trim(),
        });
        if (res.data?.success) {
          toast.success('Your bid has been updated!');
          setShowBidModal(false);
          await fetchAll(true);
        }
      } else {
        const res = await api.post('/applications', {
          project: project._id || id,
          bidAmount: numBid,
          deliveryDays: numDays,
          proposal: proposalInput.trim(),
        });
        if (res.data?.success) {
          toast.success('Bid placed successfully!');
          setShowBidModal(false);
          await fetchAll(true);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit bid.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAwardBid = async (applicationId) => {
    try {
      setAwardingId(applicationId);
      const res = await api.put(`/applications/${applicationId}/status`, {
        status: 'accepted',
      });
      if (res.data?.success) {
        toast.success('Auction awarded! You can now fund escrow.');
        await fetchAll(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to award bid.');
    } finally {
      setAwardingId(null);
    }
  };

  const handlePayNow = async () => {
    const targetId = project?._id || id;
    if (!targetId || paying) return;
    try {
      setPaying(true);
      const res = await api.post('/payments/create-checkout-session', {
        projectId: targetId,
      });
      if (res.data?.success) {
        if (res.data.localMode) {
          toast.success(res.data.message || 'Escrow funded locally!');
          navigate('/payments');
        } else if (res.data.url) {
          window.location.href = res.data.url;
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fund escrow.');
    } finally {
      setPaying(false);
    }
  };

  const handleCompleteProject = async () => {
    const targetId = project?._id || id;
    try {
      setCompleting(true);
      const res = await api.put(`/projects/${targetId}/complete`);
      if (res.data?.success) {
        toast.success('Project marked as completed!');
        setShowCompleteModal(false);
        await fetchAll(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete project.');
    } finally {
      setCompleting(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!targetUserId) return;
    try {
      setSubmittingReview(true);
      const res = await api.post('/reviews', {
        project: project._id || id,
        reviewedUser: targetUserId,
        rating: Number(reviewRating),
        comment: reviewComment.trim(),
      });
      if (res.data?.success) {
        toast.success('Review submitted!');
        setShowReviewModal(false);
        setReviewComment('');
        await fetchAll(true);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500 dark:text-slate-400">
        Loading auction room...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-rose-500 font-bold">{error || 'Project not found.'}</p>
        <Link to="/projects">
          <Button variant="outline">Back to Auctions</Button>
        </Link>
      </div>
    );
  }

  const clientId = String(project.client?._id || project.client || '');
  const acceptedFreelancerId = String(
    project.acceptedFreelancer?._id ||
      project.acceptedFreelancer ||
      project.awardedFreelancer ||
      ''
  );
  const isOwner = currentUserId && currentUserId === clientId;
  const isAcceptedFreelancer = currentUserId && currentUserId === acceptedFreelancerId;
  const isParticipant = isOwner || isAcceptedFreelancer;
  const targetUserId = isOwner ? acceptedFreelancerId : isAcceptedFreelancer ? clientId : '';
  const hasReviewed = reviews.some(
    (r) => String(r.reviewer?._id || r.reviewer) === currentUserId
  );
  const canReview = project.status === 'completed' && isParticipant && targetUserId && !hasReviewed;

  const isAuctionExpired =
    project.biddingEndDate && new Date(project.biddingEndDate) < new Date();
  const isOpenForBidding = project.status === 'open' && !isAuctionExpired;
  const isSealed = project.auctionType === 'sealed-bid' && project.status === 'open';
  const winningAmount =
    project.acceptedApplication?.bidAmount || project.currentLowestBid || project.budget;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-zinc-900 dark:text-zinc-100">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between text-xs font-bold text-zinc-500 dark:text-zinc-400">
        <Link to="/projects" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
          ← Back to Auction Floor
        </Link>
        {isOwner && (
          <Link to={`/projects/${project._id}/edit`} className="text-indigo-600 dark:text-indigo-400 hover:underline">
            Edit Listing
          </Link>
        )}
      </div>

      {/* Full-Width Auction Trading Banner */}
      <div className="rounded-2xl bg-zinc-950 text-white border border-zinc-800 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <AuctionTypeBadge type={project.auctionType} />
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-zinc-800 text-zinc-200">
              {project.category}
            </span>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {project.status}
            </span>
          </div>
          <AuctionTimer endDate={project.biddingEndDate} status={project.status} />
        </div>

        <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
          {project.title}
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-zinc-800">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Max Budget</div>
            <div className="text-xl font-black mt-0.5">${(project.budget || 0).toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              {project.status === 'open' ? 'Lowest Bid' : 'Winning Bid'}
            </div>
            <div className="text-xl font-black text-indigo-400 mt-0.5">
              {isSealed
                ? 'Sealed'
                : project.currentLowestBid
                ? `$${project.currentLowestBid.toLocaleString()}`
                : 'No bids'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Total Bids</div>
            <div className="text-xl font-black mt-0.5">{leaderboard.length}</div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Delivery Due</div>
            <div className="text-base font-bold mt-1">{new Date(project.deadline).toLocaleDateString()}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Columns: Scope + Live Bid Leaderboard + Reviews */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-stone-200 dark:border-zinc-800 p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400 font-semibold">
              <span>Posted by <strong className="text-zinc-900 dark:text-white">{project.client?.name || 'Client'}</strong></span>
              <span>Min Bid Step: <strong>${project.minBidIncrement || 5}</strong></span>
            </div>

            <div className="pt-2 border-t border-stone-200 dark:border-zinc-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                Scope &amp; Requirements
              </h2>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed">
                {project.description}
              </p>
            </div>

            {project.skills?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {project.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-lg text-xs font-semibold bg-stone-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-stone-200 dark:border-zinc-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Live Bid Leaderboard */}
          <div className="bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gavel className="w-5 h-5 text-emerald-500" />
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Live Bid Leaderboard ({leaderboard.length})
                </h2>
              </div>
              {isSealed && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-purple-500">
                  <Lock className="w-3.5 h-3.5" />
                  Sealed until awarded
                </span>
              )}
            </div>

            {leaderboard.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
                No bids placed yet. {user?.role === 'freelancer' ? 'Be the first to place a competitive bid!' : 'Waiting for freelancers to bid.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {leaderboard.map((bid, idx) => {
                  const isMine =
                    currentUserId &&
                    String(bid.freelancer?._id || bid.freelancer) === currentUserId;
                  const isLeader = !isSealed && idx === 0 && bid.status !== 'rejected';
                  const isWinner = bid.status === 'accepted';

                  return (
                    <div
                      key={bid._id}
                      className={`py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        isWinner ? 'bg-emerald-500/5 -mx-3 px-3 rounded-xl' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-extrabold text-xs ${
                            isWinner || isLeader
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isSealed ? '#' : `#${idx + 1}`}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 dark:text-white">
                              {bid.freelancer?.name || 'Freelancer'}
                            </span>
                            {isMine && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/10 text-cyan-500">
                                YOU
                              </span>
                            )}
                            {isWinner && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                                <Trophy className="w-3 h-3" /> AWARDED
                              </span>
                            )}
                            {!isWinner && isLeader && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                                LEADING
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            <span>Delivery: {bid.deliveryDays || 7} days</span>
                            {bid.revisionsCount > 1 && (
                              <span>• {bid.revisionsCount} bid updates</span>
                            )}
                            {bid.freelancer?.rating > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-amber-500">
                                <Star className="w-3 h-3 fill-amber-500" /> {bid.freelancer.rating.toFixed(1)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                            {bid.isSealed && !isOwner && !isMine
                              ? 'Sealed'
                              : `$${(bid.bidAmount || 0).toLocaleString()}`}
                          </div>
                        </div>

                        {isOwner && project.status === 'open' && bid.status === 'pending' && (
                          <Button
                            size="sm"
                            variant="primary"
                            disabled={awardingId === bid._id}
                            onClick={() => handleAwardBid(bid._id)}
                          >
                            {awardingId === bid._id ? 'Awarding...' : 'Award Bid'}
                          </Button>
                        )}

                        {isOwner && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              navigate('/messages', {
                                state: {
                                  participantId: bid.freelancer?._id,
                                  projectId: project._id,
                                },
                              })
                            }
                          >
                            <MessageSquare className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Reviews Section */}
          {reviews.length > 0 && (
            <div className="bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Project Reviews ({reviews.length})
              </h2>
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{rev.reviewer?.name || 'User'}</span>
                      <span className="text-amber-500 font-bold text-sm">{'★'.repeat(rev.rating)}</span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Auction Summary & Action Box */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900/80 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 sticky top-24">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Max Budget
                </span>
                <span className="text-lg font-bold text-slate-900 dark:text-white">
                  ${(project.budget || 0).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {project.status === 'open' ? 'Current Lowest Bid' : 'Winning Bid'}
                </span>
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {isSealed
                    ? 'Sealed'
                    : project.currentLowestBid
                    ? `$${project.currentLowestBid.toLocaleString()}`
                    : 'No bids yet'}
                </span>
              </div>

              {!isSealed && project.currentLowestBid && project.currentLowestBid < project.budget && (
                <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-2 rounded-xl">
                  <span className="flex items-center gap-1">
                    <TrendingDown className="w-4 h-4" /> Budget Savings
                  </span>
                  <span>
                    ${(project.budget - project.currentLowestBid).toLocaleString()} (
                    {Math.round(((project.budget - project.currentLowestBid) / project.budget) * 100)}%)
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>Min Bid Step</span>
                <strong className="text-slate-800 dark:text-slate-200">
                  ${project.minBidIncrement || 5}
                </strong>
              </div>
            </div>

            {/* Freelancer Action */}
            {(!user || user.role === 'freelancer') && isOpenForBidding && (
              <div className="space-y-3">
                {myBid && (
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-xs space-y-1">
                    <div className="font-bold text-cyan-600 dark:text-cyan-400">
                      Your Current Bid: ${myBid.bidAmount.toLocaleString()} ({myBid.deliveryDays}d)
                    </div>
                    <div className="text-slate-600 dark:text-slate-400">
                      {!isSealed && project.currentLowestBid === myBid.bidAmount
                        ? 'You currently hold the lowest bid!'
                        : 'You can lower your bid to take the lead.'}
                    </div>
                  </div>
                )}
                <Button variant="primary" size="lg" className="w-full" onClick={handleOpenBidModal}>
                  {myBid ? (
                    <span className="flex items-center justify-center gap-2">
                      <Edit3 className="w-4 h-4" /> Revise / Lower My Bid
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <Gavel className="w-4 h-4" /> Place Competitive Bid
                    </span>
                  )}
                </Button>
              </div>
            )}

            {/* Client Owner Controls */}
            {isOwner && project.status === 'open' && (
              <Link to={`/applications/${project._id}`} className="block">
                <Button variant="secondary" size="md" className="w-full">
                  Review All Proposals ({leaderboard.length})
                </Button>
              </Link>
            )}

            {isOwner && project.status === 'in-progress' && (
              <div className="space-y-3">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={paying}
                  onClick={handlePayNow}
                >
                  <span className="flex items-center justify-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    {paying ? 'Funding Escrow...' : `Fund Escrow ($${winningAmount.toLocaleString()})`}
                  </span>
                </Button>

                <Button
                  variant="outline"
                  size="md"
                  className="w-full"
                  onClick={() => setShowCompleteModal(true)}
                >
                  <span className="flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Mark Project Completed
                  </span>
                </Button>
              </div>
            )}

            {isParticipant && targetUserId && (
              <Button
                variant="outline"
                size="md"
                className="w-full"
                onClick={() =>
                  navigate('/messages', {
                    state: { participantId: targetUserId, projectId: project._id },
                  })
                }
              >
                <span className="flex items-center justify-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  {isOwner ? 'Message Freelancer' : 'Message Client'}
                </span>
              </Button>
            )}

            {canReview && (
              <Button
                variant="primary"
                size="md"
                className="w-full"
                onClick={() => setShowReviewModal(true)}
              >
                Leave a Review
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Place / Revise Bid Modal */}
      {showBidModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {myBid ? 'Revise Your Bid' : 'Place a Competitive Bid'}
              </h3>
              <button
                onClick={() => setShowBidModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            {!isSealed && project.currentLowestBid && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs flex items-center justify-between">
                <span>Current lowest bid to beat:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 text-sm">
                  ${project.currentLowestBid.toLocaleString()}
                </strong>
              </div>
            )}

            <form onSubmit={handleBidSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1">
                    Your Bid ($ USD)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={project.budget}
                    required
                    value={bidAmountInput}
                    onChange={(e) => setBidAmountInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1">
                    Delivery (Days)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={deliveryDaysInput}
                    onChange={(e) => setDeliveryDaysInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>
              </div>

              {!isSealed && project.currentLowestBid && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setBidAmountInput(
                        String(Math.max(1, project.currentLowestBid - (project.minBidIncrement || 5)))
                      )
                    }
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                  >
                    Undercut by ${project.minBidIncrement || 5}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBidAmountInput(String(Math.max(1, project.currentLowestBid - 25)))
                    }
                    className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                  >
                    Undercut by $25
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1">
                  Proposal / Approach
                </label>
                <textarea
                  rows={4}
                  required
                  value={proposalInput}
                  onChange={(e) => setProposalInput(e.target.value)}
                  placeholder="Explain your plan, relevant experience, and deliverables..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setShowBidModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : myBid ? 'Update Bid' : 'Submit Bid'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Complete Modal */}
      {showCompleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-extrabold">Mark Project as Completed?</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Confirm that deliverables are complete. You can release escrow and leave a review afterward.
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowCompleteModal(false)}>Cancel</Button>
              <Button variant="primary" disabled={completing} onClick={handleCompleteProject}>
                {completing ? 'Completing...' : 'Confirm Completion'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-extrabold">Leave a Review</h3>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Rating</label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Star{n > 1 ? 's' : ''}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase mb-1">Comment</label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowReviewModal(false)}>Cancel</Button>
                <Button type="submit" variant="primary" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;
