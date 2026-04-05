const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
  file: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'File',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  analysisType: {
    type: String,
    enum: ['basic', 'statistical', 'correlation', 'timeseries'],
    default: 'basic'
  },
  results: {
    summary: {
      mean: Object,
      median: Object,
      mode: Object,
      stdDev: Object,
      variance: Object,
      min: Object,
      max: Object,
      quartiles: Object
    },
    correlations: Object,
    distributions: Object,
    outliers: Array,
    recommendations: Array
  },
  charts: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 2592000 // Auto-delete after 30 days
  }
});

module.exports = mongoose.model('Analytics', analyticsSchema);