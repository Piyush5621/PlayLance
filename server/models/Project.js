const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true,
  },
  skills: {
    type: [String],
    default: [],
  },
  budget: {
    type: Number,
    required: [true, 'Max budget is required'],
    min: [1, 'Budget must be greater than 0'],
  },
  auctionType: {
    type: String,
    enum: {
      values: ['reverse-auction', 'sealed-bid', 'fixed-price'],
      message: 'Auction type must be reverse-auction, sealed-bid, or fixed-price',
    },
    default: 'reverse-auction',
  },
  biddingEndDate: {
    type: Date,
    default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  },
  minBidIncrement: {
    type: Number,
    default: 5,
    min: [1, 'Minimum bid step must be at least 1'],
  },
  currentLowestBid: {
    type: Number,
    default: null,
  },
  bidCount: {
    type: Number,
    default: 0,
  },
  deadline: {
    type: Date,
    required: [true, 'Deadline is required'],
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Client is required'],
  },
  awardedApplication: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    default: null,
  },
  awardedFreelancer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  status: {
    type: String,
    enum: {
      values: ['open', 'in-progress', 'completed', 'cancelled'],
      message: 'Status must be one of: open, in-progress, completed, cancelled',
    },
    default: 'open',
  },
  applications: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Application',
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Project = mongoose.model('Project', projectSchema);

module.exports = Project;
