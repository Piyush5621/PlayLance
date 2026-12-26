const mongoose = require('mongoose');

const bidHistorySchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    deliveryDays: {
      type: Number,
      default: 7,
      min: 1,
    },
    proposal: {
      type: String,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema({
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'Project is required'],
  },
  freelancer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Freelancer is required'],
  },
  proposal: {
    type: String,
    required: [true, 'Proposal is required'],
    trim: true,
  },
  bidAmount: {
    type: Number,
    required: [true, 'Bid amount is required'],
    min: [1, 'Bid amount must be greater than 0'],
  },
  deliveryDays: {
    type: Number,
    default: 7,
    min: [1, 'Delivery days must be at least 1'],
  },
  bidHistory: {
    type: [bidHistorySchema],
    default: [],
  },
  status: {
    type: String,
    enum: {
      values: ['pending', 'accepted', 'rejected'],
      message: 'Status must be one of: pending, accepted, rejected',
    },
    default: 'pending',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// One active bid record per freelancer per project (revised via bidHistory)
applicationSchema.index({ project: 1, freelancer: 1 }, { unique: true });

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;
