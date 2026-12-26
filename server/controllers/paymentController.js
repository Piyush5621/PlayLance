const mongoose = require('mongoose');
const Stripe = require('stripe');
const Payment = require('../models/Payment');
const Project = require('../models/Project');
const Application = require('../models/Application');
const createNotification = require('../utils/createNotification');

let _stripe;
const getStripe = () => {
  if (!_stripe) {
    _stripe = Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return _stripe;
};

const isLocalPaymentMode = () => {
  return (
    process.env.PAYMENT_MODE === 'local' ||
    !process.env.STRIPE_SECRET_KEY ||
    process.env.STRIPE_SECRET_KEY.includes('your_stripe')
  );
};

// ──────────────────────────────────────────────
// @desc    Fund Escrow (Local Escrow or Stripe Checkout Session)
// @route   POST /api/payments/create-checkout-session
// @access  Private (client only)
// ──────────────────────────────────────────────
const createCheckoutSession = async (req, res, next) => {
  try {
    const projectId = req.body.projectId || req.body.project;

    if (req.user.role !== 'client') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Only client users can fund project escrow',
      });
    }

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid projectId is required',
      });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    if (project.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only pay for your own projects',
      });
    }

    const acceptedApplication = await Application.findOne({
      project: projectId,
      status: 'accepted',
    });

    if (!acceptedApplication) {
      return res.status(400).json({
        success: false,
        message: 'No accepted bid found for this project. Award a bid first.',
      });
    }

    // Prevent duplicate paid/escrowed payment for the same project
    const existingPaid = await Payment.findOne({
      project: projectId,
      status: 'paid',
    });
    if (existingPaid) {
      return res.status(409).json({
        success: false,
        message: 'Escrow has already been funded for this project',
        payment: existingPaid,
      });
    }

    // Use the winning bidAmount (not project.budget!)
    const amount = acceptedApplication.bidAmount;

    if (isLocalPaymentMode()) {
      const localTxId = `LOCAL-ESCROW-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

      const payment = await Payment.create({
        project: projectId,
        client: req.user._id,
        freelancer: acceptedApplication.freelancer,
        amount,
        status: 'paid',
        escrowStatus: 'in_escrow',
        paymentMethod: 'local_escrow',
        transactionId: localTxId,
      });

      await createNotification({
        recipient: acceptedApplication.freelancer,
        sender: req.user._id,
        type: 'ESCROW_FUNDED',
        message: `Client funded $${amount.toLocaleString()} into PlayLance Escrow for "${project.title}".`,
        relatedProject: project._id,
      }).catch(() => {});

      return res.status(201).json({
        success: true,
        localMode: true,
        message: `Escrow funded with $${amount.toLocaleString()} (Local Mode)`,
        paymentId: payment._id,
        payment,
      });
    }

    // Stripe Checkout fallback if real Stripe key is configured
    const amountInSmallestUnit = Math.round(amount * 100);
    const session = await getStripe().checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: project.title,
              description: `Winning bid escrow for project: ${project.title}`,
            },
            unit_amount: amountInSmallestUnit,
          },
          quantity: 1,
        },
      ],
      metadata: {
        projectId: projectId.toString(),
        clientId: req.user._id.toString(),
        freelancerId: acceptedApplication.freelancer.toString(),
      },
      success_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/my-projects?payment_success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payments?cancelled=true`,
    });

    const payment = await Payment.create({
      project: projectId,
      client: req.user._id,
      freelancer: acceptedApplication.freelancer,
      amount,
      status: 'pending',
      escrowStatus: 'none',
      paymentMethod: 'stripe',
      transactionId: session.id,
    });

    return res.status(201).json({
      success: true,
      localMode: false,
      message: 'Checkout session created successfully',
      url: session.url,
      paymentId: payment._id,
      sessionId: session.id,
      payment,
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
// @desc    Release escrow funds to freelancer
// @route   PUT /api/payments/:id/release
// @access  Private (client — project owner only)
// ──────────────────────────────────────────────
const releaseEscrow = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid payment ID' });
    }

    const payment = await Payment.findById(id).populate('project', 'title');
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    if (payment.client.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the client can release escrow funds',
      });
    }

    if (payment.escrowStatus === 'released') {
      return res.status(400).json({
        success: false,
        message: 'Escrow funds have already been released',
      });
    }

    if (payment.status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Payment must be funded before releasing escrow',
      });
    }

    payment.escrowStatus = 'released';
    await payment.save();

    await createNotification({
      recipient: payment.freelancer,
      sender: req.user._id,
      type: 'ESCROW_RELEASED',
      message: `$${payment.amount.toLocaleString()} has been released to you for "${payment.project?.title || 'Project'}"!`,
      relatedProject: payment.project?._id || payment.project,
    }).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Escrow funds released to freelancer',
      payment,
    });
  } catch (error) {
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Get payments for the logged-in user (client or freelancer)
// @route   GET /api/payments/my
// @access  Private
// ──────────────────────────────────────────────
const getMyPayments = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const payments = await Payment.find({
      $or: [{ client: userId }, { freelancer: userId }],
    })
      .populate('project', 'title budget currentLowestBid auctionType status')
      .populate('client', 'name email')
      .populate('freelancer', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Get a single payment by ID
// @route   GET /api/payments/:id
// @access  Private (related client or freelancer)
// ──────────────────────────────────────────────
const getPaymentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid payment ID' });
    }

    const payment = await Payment.findById(id)
      .populate('project', 'title budget status')
      .populate('client', 'name email')
      .populate('freelancer', 'name email');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    const isClient = payment.client._id.toString() === req.user._id.toString();
    const isFreelancer = payment.freelancer._id.toString() === req.user._id.toString();

    if (!isClient && !isFreelancer) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own payments',
      });
    }

    return res.status(200).json({ success: true, payment });
  } catch (error) {
    next(error);
  }
};

// ──────────────────────────────────────────────
// @desc    Stripe webhook handler
// @route   POST /api/payments/webhook
// @access  Public
// ──────────────────────────────────────────────
const stripeWebhook = async (req, res) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return res.status(500).json({
      success: false,
      message: 'Webhook error: STRIPE_WEBHOOK_SECRET is missing',
    });
  }

  const sig = req.headers['stripe-signature'];
  if (!sig) {
    return res.status(400).json({
      success: false,
      message: 'Webhook error: Missing stripe-signature header',
    });
  }

  let event;
  try {
    event = getStripe().webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err) {
    return res.status(400).json({ success: false, message: `Webhook Error: ${err.message}` });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const payment = await Payment.findOne({ transactionId: session.id });
    if (payment) {
      payment.status = 'paid';
      payment.escrowStatus = 'in_escrow';
      await payment.save();
      await createNotification({
        recipient: payment.freelancer,
        sender: payment.client,
        type: 'PAYMENT_COMPLETED',
        message: `Payment of $${payment.amount} has been placed in escrow.`,
        relatedProject: payment.project,
      }).catch(() => {});
    }
  }

  return res.status(200).json({ received: true });
};

module.exports = {
  createCheckoutSession,
  releaseEscrow,
  getMyPayments,
  getPaymentById,
  stripeWebhook,
};
