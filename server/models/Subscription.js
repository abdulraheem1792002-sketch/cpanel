import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  userEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    index: true
  },
  product: {
    type: String,
    required: true,
    enum: ['admin', 'pro', 'plus', 'premier']
  },
  amount: {
    type: Number,
    required: true
  },
  licenseKey: {
    type: String,
    default: null
  },
  licenseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'License',
    default: null
  },
  ipAddress: {
    type: String,
    required: true,
    trim: true
  },
  paymentMethod: {
    type: String,
    enum: ['automatic', 'manual'],
    default: 'automatic',
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'past_due', 'canceled', 'expired'],
    default: 'active'
  },
  // Stripe subscription details
  stripeSubscriptionId: {
    type: String,
    default: null,
    index: true
  },
  stripeCustomerId: {
    type: String,
    default: null
  },
  stripePaymentMethodId: {
    type: String,
    default: null
  },
  // Subscription dates
  startDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  currentPeriodStart: {
    type: Date,
    required: true,
    default: Date.now
  },
  currentPeriodEnd: {
    type: Date,
    required: true
  },
  nextBillingDate: {
    type: Date,
    required: true
  },
  purchaseDay: {
    type: Number,
    required: true,
    min: 1,
    max: 31,
    default: 10
  },
  // Reminder tracking
  reminder7DaysSent: {
    type: Boolean,
    default: false
  },
  reminder3DaysSent: {
    type: Boolean,
    default: false
  },
  reminder1DaySent: {
    type: Boolean,
    default: false
  },
  // Cancellation
  canceledAt: {
    type: Date,
    default: null
  },
  cancelAtPeriodEnd: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for efficient queries
subscriptionSchema.index({ nextBillingDate: 1, status: 1 });
subscriptionSchema.index({ userEmail: 1, status: 1 });

const Subscription = mongoose.model('Subscription', subscriptionSchema);

export default Subscription;

