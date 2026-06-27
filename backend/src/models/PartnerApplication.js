const mongoose = require('mongoose');

const partnerApplicationSchema = new mongoose.Schema({
  contactName: {
    type:     String,
    required: [true, 'Contact name is required'],
    trim:     true,
  },
  brandTitle: {
    type:     String,
    required: [true, 'Brand / café name is required'],
    trim:     true,
  },
  city: {
    type:    String,
    required: false,
    default: 'Bangalore',
  },
  outlets: {
    type:    String,
    default: '1',
  },
  contactEmail: {
    type:      String,
    required:  [true, 'Contact email is required'],
    lowercase: true,
    trim:      true,
  },
  acceptedTerms: {
    type:    Boolean,
    default: false,
  },
  submittedAt: {
    type:    Date,
    default: Date.now,
  },
  status: {
    type:    String,
    enum:    ['pending', 'contacted', 'onboarded'],
    default: 'pending',
  },
});

module.exports = mongoose.model('PartnerApplication', partnerApplicationSchema);
