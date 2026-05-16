import mongoose from 'mongoose'

const studentAttendanceSchema = new mongoose.Schema({

  studentId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Student',
    required: true
  },

  status: {
    type:     String,
    enum:     ['present', 'absent', 'late'],
    required: true
  },

  editHistory: [{
    editedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    editedAt:  { type: Date, default: Date.now },
    oldStatus: { type: String },
    newStatus: { type: String },
    reason:    { type: String, default: null },
    approvalStatus: {
      type:    String,
      enum:    ['approved', 'pending'],
      default: 'approved'
    }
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

}, { _id: true })

const attendanceSchema = new mongoose.Schema({

  collegeId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'College',
    required: true
  },

  classId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Class',
    required: true
  },

  date:         { type: String,  required: true },
  academicYear: { type: String,  required: true },

  markedBy: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true
  },

  isSubstitute: { type: Boolean, default: false },

  students: [studentAttendanceSchema],

}, { timestamps: true })

attendanceSchema.index(
  { collegeId: 1, classId: 1, date: 1 },
  { unique: true }
)

export default mongoose.model('Attendance', attendanceSchema)
