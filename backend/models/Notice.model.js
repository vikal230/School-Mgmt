import mongoose from 'mongoose'

const noticeSchema = new mongoose.Schema({

  collegeId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'College',
    required: true
  },

  // School wide ya class specific
  type: {
    type:    String,
    enum:    ['school', 'class'],
    default: 'school'
  },

  // Sirf class notice ke liye
  classId: {
    type:    mongoose.Schema.Types.ObjectId,
    ref:     'Class',
    default: null
  },

  // Kisne banaya
  createdBy: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true
  },

  title: {
    type:      String,
    required:  true,
    trim:      true,
    maxlength: 200
  },

  message: {
    type:     String,
    required: true,
    trim:     true
  },

  // Priority
  priority: {
    type:    String,
    enum:    ['normal', 'important', 'urgent'],
    default: 'normal'
  },

  // Active hai ya nahi
  isActive: { type: Boolean, default: true },

}, { timestamps: true })

export default mongoose.model('Notice', noticeSchema)