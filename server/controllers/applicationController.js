const mongoose = require('mongoose');
const Application = require('../models/Application');
const Project = require('../models/Project');
const createNotification = require('../utils/createNotification');

// Helper: recalculate project's currentLowestBid and bidCount
const syncProjectBidStats = async (projectDoc) => {
  const apps = await Application.find({
    project: projectDoc._id,
    status: { $in: ['pending', 'accepted'] },
  }).sort({ bidAmount: 1, createdAt: 1 });

  projectDoc.bidCount = apps.length;
  projectDoc.currentLowestBid = apps.length > 0 ? apps[0].bidAmount : null;
  await projectDoc.save();
  return apps;
};

// ──────────────────────────────────────────────
// @desc    Place a bid / application on a project
// @route   POST /api/applications
// @access  Private (freelancer only)
// ──────────────────────────────────────────────
const createApplication = async (req, res, next) => {
  try {
    const { project, proposal, bidAmount, deliveryDays } = req.body;

    if (!project || !proposal || bidAmount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: project, proposal, and bidAmount',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(project)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    if (typeof proposal !== 'string' || !proposal.trim()) {
      return res.status(400).json({ success: false, message: 'Proposal cannot be empty' });
    }

    const numericBid = Number(bidAmount);
    if (isNaN(numericBid) || numericBid <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Bid amount must be a number greater than 0',
      });
    }

    const numericDays = deliveryDays !== undefined ? Number(deliveryDays) : 7;
    if (isNaN(numericDays) || numericDays < 1) {
      return res.status(400).json({
        success: false,
        message: 'Delivery days must be at least 1',
      });
    }

    const targetProject = await Project.findById(project);
    if (!targetProject) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (targetProject.status !== 'open') {
      return res.status(400).json({
        success: false,
        message: 'Cannot place a bid on a project that is not open',
      });
    }

    if (targetProject.biddingEndDate && new Date(targetProject.biddingEndDate) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Bidding has closed for this auction',
      });
    }

    if (targetProject.client.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot bid on your own project',
      });
    }

    if (numericBid > targetProject.budget) {
      return res.status(400).json({
        success: false,
        message: `Bid amount cannot exceed the project max budget ($${targetProject.budget})`,
      });
    }

    const existingApplication = await Application.findOne({
      project,
      freelancer: req.user._id,
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active bid. Use update bid to revise your offer.',
      });
    }

    // Track previous lowest bidder for OUTBID notification
    const previousLowestApp = await Application.findOne({
      project,
      status: 'pending',
    }).sort({ bidAmount: 1, createdAt: 1 });

    const application = await Application.create({
      project,
      freelancer: req.user._id,
      proposal: proposal.trim(),
      bidAmount: numericBid,
      deliveryDays: numericDays,
      bidHistory: [
        {
          amount: numericBid,
          deliveryDays: numericDays,
          proposal: proposal.trim(),
          createdAt: new Date(),
        },
      ],
    });

    targetProject.applications.push(application._id);

    // Anti-sniping: extend auction by 2 minutes if bid placed in last 60 seconds
    if (targetProject.biddingEndDate) {
      const msLeft = new Date(targetProject.biddingEndDate).getTime() - Date.now();
      if (msLeft > 0 && msLeft < 60 * 1000) {
        targetProject.biddingEndDate = new Date(Date.now() + 2 * 60 * 1000);
      }
    }

    await syncProjectBidStats(targetProject);

    // Notify client
    await createNotification({
      recipient: targetProject.client,
      sender: req.user._id,
      type: 'APPLICATION_RECEIVED',
      message: `New $${numericBid.toLocaleString()} bid received on "${targetProject.title}"`,
      relatedProject: targetProject._id,
      relatedApplication: application._id,
    }).catch(() => {});

    // Notify previous lowest bidder if outbid in reverse-auction
    if (
      targetProject.auctionType === 'reverse-auction' &&
      previousLowestApp &&
      numericBid < previousLowestApp.bidAmount &&
      previousLowestApp.freelancer.toString() !== req.user._id.toString()
    ) {
      await createNotification({
        recipient: previousLowestApp.freelancer,
        sender: req.user._id,
        type: 'OUTBID',
        message: `You were outbid on "${targetProject.title}"! New lowest bid is $${numericBid.toLocaleString()}.`,
        relatedProject: targetProject._id,
        relatedApplication: previousLowestApp._id,
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: 'Bid submitted successfully',
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'You have already placed a bid on this project',
      });
    }
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Revise / lower an existing bid in a live auction
// @route   PUT /api/applications/:id/bid
// @access  Private (freelancer — bid owner only)
// ──────────────────────────────────────────────
const updateBid = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { bidAmount, proposal, deliveryDays } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID' });
    }

    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    if (application.freelancer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only update your own bid' });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot revise a bid that has already been accepted or rejected',
      });
    }

    const targetProject = await Project.findById(application.project);
    if (!targetProject || targetProject.status !== 'open') {
      return res.status(400).json({
        success: false,
        message: 'Project auction is no longer open for bidding',
      });
    }

    if (targetProject.biddingEndDate && new Date(targetProject.biddingEndDate) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Bidding has closed for this auction',
      });
    }

    const numericBid = bidAmount !== undefined ? Number(bidAmount) : application.bidAmount;
    if (isNaN(numericBid) || numericBid <= 0) {
      return res.status(400).json({ success: false, message: 'Bid amount must be greater than 0' });
    }

    if (numericBid > targetProject.budget) {
      return res.status(400).json({
        success: false,
        message: `Bid amount cannot exceed the max budget ($${targetProject.budget})`,
      });
    }

    const numericDays = deliveryDays !== undefined ? Number(deliveryDays) : application.deliveryDays;
    const resolvedProposal = proposal !== undefined && proposal.trim() ? proposal.trim() : application.proposal;

    // Check previous lowest bidder before updating
    const previousLowestApp = await Application.findOne({
      project: targetProject._id,
      status: 'pending',
    }).sort({ bidAmount: 1, createdAt: 1 });

    application.bidAmount = numericBid;
    application.deliveryDays = numericDays;
    application.proposal = resolvedProposal;
    application.updatedAt = new Date();
    application.bidHistory.push({
      amount: numericBid,
      deliveryDays: numericDays,
      proposal: resolvedProposal,
      createdAt: new Date(),
    });
    await application.save();

    // Anti-sniping extension
    if (targetProject.biddingEndDate) {
      const msLeft = new Date(targetProject.biddingEndDate).getTime() - Date.now();
      if (msLeft > 0 && msLeft < 60 * 1000) {
        targetProject.biddingEndDate = new Date(Date.now() + 2 * 60 * 1000);
      }
    }

    await syncProjectBidStats(targetProject);

    // Notify client
    await createNotification({
      recipient: targetProject.client,
      sender: req.user._id,
      type: 'BID_UPDATED',
      message: `A freelancer revised their bid to $${numericBid.toLocaleString()} on "${targetProject.title}"`,
      relatedProject: targetProject._id,
      relatedApplication: application._id,
    }).catch(() => {});

    // Notify previous leader if undercut
    if (
      targetProject.auctionType === 'reverse-auction' &&
      previousLowestApp &&
      numericBid < previousLowestApp.bidAmount &&
      previousLowestApp.freelancer.toString() !== req.user._id.toString()
    ) {
      await createNotification({
        recipient: previousLowestApp.freelancer,
        sender: req.user._id,
        type: 'OUTBID',
        message: `You were outbid on "${targetProject.title}"! New lowest bid is $${numericBid.toLocaleString()}.`,
        relatedProject: targetProject._id,
        relatedApplication: previousLowestApp._id,
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: 'Bid updated successfully',
      application,
    });
  } catch (error) {
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Get public/authenticated bid leaderboard for a project
// @route   GET /api/projects/:projectId/bids
// @access  Public (respects sealed-bid privacy)
// ──────────────────────────────────────────────
const getProjectBidLeaderboard = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const apps = await Application.find({ project: projectId })
      .populate('freelancer', 'name profileImage rating skills')
      .sort({ bidAmount: 1, createdAt: 1 });

    const isSealedAndOpen =
      project.auctionType === 'sealed-bid' && project.status === 'open';

    const bids = apps.map((app, index) => ({
      _id: app._id,
      rank: isSealedAndOpen ? null : index + 1,
      freelancer: app.freelancer,
      bidAmount: isSealedAndOpen ? null : app.bidAmount,
      deliveryDays: app.deliveryDays,
      status: app.status,
      isSealed: isSealedAndOpen,
      revisionsCount: app.bidHistory ? app.bidHistory.length : 1,
      updatedAt: app.updatedAt || app.createdAt,
      createdAt: app.createdAt,
    }));

    return res.status(200).json({
      success: true,
      auctionType: project.auctionType,
      currentLowestBid: isSealedAndOpen ? null : project.currentLowestBid,
      bidCount: apps.length,
      bids,
    });
  } catch (error) {
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Get applications by the logged-in freelancer
// @route   GET /api/applications/my
// @access  Private (freelancer only)
// ──────────────────────────────────────────────
const getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({ freelancer: req.user._id })
      .populate(
        'project',
        'title description category budget auctionType biddingEndDate currentLowestBid bidCount deadline status client'
      )
      .sort({ updatedAt: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Get all applications for a specific project
// @route   GET /api/projects/:projectId/applications
// @access  Private (client — project owner only)
// ──────────────────────────────────────────────
const getProjectApplications = async (req, res, next) => {
  try {
    const { projectId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ success: false, message: 'Invalid project ID' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the project owner can view applications',
      });
    }

    const applications = await Application.find({ project: projectId })
      .populate('freelancer', 'name email profileImage skills rating')
      .sort({ bidAmount: 1, createdAt: 1 });

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Update application status (award/accept or reject)
// @route   PUT /api/applications/:id/status
// @access  Private (client — project owner only)
// ──────────────────────────────────────────────
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID' });
    }

    if (!status || !['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "accepted" or "rejected"',
      });
    }

    const application = await Application.findById(id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const project = await Project.findById(application.project);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Related project not found' });
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only the project owner can update application status',
      });
    }

    application.status = status;
    await application.save();

    if (status === 'accepted') {
      project.status = 'in-progress';
      project.awardedApplication = application._id;
      project.awardedFreelancer = application.freelancer;
      await project.save();

      const otherPendingApps = await Application.find({
        project: application.project,
        _id: { $ne: application._id },
        status: 'pending',
      });

      await Application.updateMany(
        {
          project: application.project,
          _id: { $ne: application._id },
          status: 'pending',
        },
        { $set: { status: 'rejected' } }
      );

      await createNotification({
        recipient: application.freelancer,
        sender: req.user._id,
        type: 'AUCTION_AWARDED',
        message: `Congratulations! Your $${application.bidAmount.toLocaleString()} bid won the auction for "${project.title}".`,
        relatedProject: project._id,
        relatedApplication: application._id,
      }).catch(() => {});

      for (const rejectedApp of otherPendingApps) {
        await createNotification({
          recipient: rejectedApp.freelancer,
          sender: req.user._id,
          type: 'APPLICATION_REJECTED',
          message: `The auction for "${project.title}" was awarded to another freelancer.`,
          relatedProject: project._id,
          relatedApplication: rejectedApp._id,
        }).catch(() => {});
      }
    } else if (status === 'rejected') {
      await syncProjectBidStats(project);
      await createNotification({
        recipient: application.freelancer,
        sender: req.user._id,
        type: 'APPLICATION_REJECTED',
        message: `Your bid for "${project.title}" was rejected.`,
        relatedProject: project._id,
        relatedApplication: application._id,
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      message: `Bid ${status} successfully`,
      application,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Get a single application by ID
// @route   GET /api/applications/:id
// @access  Private (related freelancer or project owner)
// ──────────────────────────────────────────────
const getApplicationById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid application ID' });
    }

    const application = await Application.findById(id)
      .populate('project', 'title description category budget auctionType biddingEndDate deadline status client')
      .populate('freelancer', 'name email profileImage skills rating');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const isFreelancer = application.freelancer._id.toString() === req.user._id.toString();
    const isProjectOwner = application.project.client.toString() === req.user._id.toString();

    if (!isFreelancer && !isProjectOwner) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own applications',
      });
    }

    return res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createApplication,
  updateBid,
  getProjectBidLeaderboard,
  getMyApplications,
  getProjectApplications,
  updateApplicationStatus,
  getApplicationById,
};
