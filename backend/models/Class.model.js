import mongoose from 'mongoose'

const classSchema = new mongoose.Schema({

  // College reference
  collegeId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'College',
    required: true
  },

  // Class name — 1 to 12
  className: {
    type:     Number,
    required: true,
    min:      1,
    max:      12
  },

  // Section — A, B, C, D... dynamic, koi limit nahi
  section: {
    type:     String,
    required: true,
    trim:     true,
    uppercase: true
  },

  // Is section ka class teacher
  classTeacherId: {
    type:    mongoose.Schema.Types.ObjectId,
    ref:     'User',
    default: null
  },

  // Academic year — jaise "2025-26"
  academicYear: {
    type:     String,
    required: true
  },

  // Class active hai ya archived
  status: {
    type:    String,
    enum:    ['active', 'archived'],
    default: 'active'
  },

}, { timestamps: true })

// Same college mein same year mein same class+section dobara nahi ban sakti
classSchema.index(
  { collegeId: 1, className: 1, section: 1, academicYear: 1 },
  { unique: true }
)

export default mongoose.model('Class', classSchema)