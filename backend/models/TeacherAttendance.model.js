import mongoose from 'mongoose'

const teacherAttendanceSchema = new mongoose.Schema({

  collegeId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'College',
    required: true
  },

  teacherId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true
  },

  date:   { type: String,  required: true },

  status: {
    type:    String,
    enum:    ['present', 'absent', 'late'],
    required: true
  },

  markedBy: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true
  },

  verificationStatus: {
    type:    String,
    enum:    ['verified', 'pending'],
    default: 'pending'
  },

  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  verifiedAt: { type: Date, default: null },

  editHistory: [{
    editedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    editedAt:  { type: Date, default: Date.now },
    oldStatus: { type: String },
    newStatus: { type: String },
    reason:    { type: String, default: null }
  }],

  pendingEdit: {
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    requestedAt: { type: Date,   default: null },
    newStatus:   { type: String, default: null },
    reason:      { type: String, default: null },
    status: {
      type:    String,
      enum:    ['pending', 'approved', 'rejected'],
      default: 'pending'
    }
  }

}, { timestamps: true })

teacherAttendanceSchema.index(
  { collegeId: 1, teacherId: 1, date: 1 },
  { unique: true }
)

export default mongoose.model('TeacherAttendance', teacherAttendanceSchema)
