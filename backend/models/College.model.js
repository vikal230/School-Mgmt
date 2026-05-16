import mongoose from 'mongoose'

const collegeSchema = new mongoose.Schema({

  // Basic college info
  name:       { type: String, required: true, trim: true },
  email:      { type: String, required: true, unique: true, lowercase: true },
  phone:      { type: String, required: true },
  city:       { type: String, required: true },
  address:    { type: String, required: true },

  // SuperAdmin approval status
  status: {
    type:    String,
    enum:    ['pending', 'approved', 'rejected', 'blocked'],
    default: 'pending'
  },

  // Subscription plan
  plan: {
    type:    String,
    enum:    ['free', 'basic', 'pro'],
    default: 'free'
  },

  // Plan expiry date
  planExpiresAt: { type: Date, default: null },

  // Principal (assigned after approval)
  principalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref:  'User',
    default: null
  },

}, { timestamps: true })

export default mongoose.model('College', collegeSchema)