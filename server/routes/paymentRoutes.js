const express = require('express');
const router = express.Router();
const {
  createCheckoutSession,
  releaseEscrow,
  getMyPayments,
  getPaymentById,
  stripeWebhook,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const { allowRoles } = require('../middleware/roleMiddleware');

router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

router.post('/create-checkout-session', protect, allowRoles('client'), createCheckoutSession);
router.post('/local-checkout', protect, allowRoles('client'), createCheckoutSession);
router.post('/create', protect, allowRoles('client'), createCheckoutSession);

router.put('/:id/release', protect, allowRoles('client'), releaseEscrow);

router.get('/my', protect, getMyPayments);

router.get('/test', (req, res) => {
  res.status(200).json({ success: true, message: 'Payments API working' });
});

router.get('/:id', protect, getPaymentById);

module.exports = router;
