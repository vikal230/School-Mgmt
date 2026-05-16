import mongoose from 'mongoose'

// ─────────────────────────────────────────
// Subject wise marks
// ─────────────────────────────────────────
const subjectMarkSchema = new mongoose.Schema({

  subjectName:    { type: String, required: true },
  totalMarks:     { type: Number, required: true },
  marksObtained:  { type: Number, required: true },
  grade:          { type: String, default: null },
  remarks:        { type: String, default: null },

  // Edit history
  editHistory: [{
    editedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    editedAt:  { type: Date, default: Date.now },
    oldMarks:  { type: Number },
    newMarks:  { type: Number },
    reason:    { type: String, default: null }
  }]

}, { _id: true })

// ─────────────────────────────────────────
// Main Marks Schema
// ─────────────────────────────────────────
const marksSchema = new mongoose.Schema({

  collegeId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'College',
    required: true
  },

  studentId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Student',
    required: true
  },

  classId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Class',
    required: true
  },

  academicYear: { type: String, required: true },

  // Exam type
  examType: {
    type:    String,
    enum:    ['unitTest', 'halfYearly', 'final', 'preBoard', 'practical', 'project'],
    required: true
  },

  // Subject wise marks
  subjects: [subjectMarkSchema],

  // ── Auto Calculated ──
  totalMarks:     { type: Number, default: 0 },
  marksObtained:  { type: Number, default: 0 },
  percentage:     { type: Number, default: 0 },
  overallGrade:   { type: String, default: null },
  rank:           { type: Number, default: null },

  // Passing marks (principal ne set kiya)
  passingPercentage: { type: Number, default: 33 },

  // Pass ya Fail
  result: {
    type:    String,
    enum:    ['pass', 'fail', 'pending'],
    default: 'pending'
  },

  // Promoted to next class
  promotedToClass: { type: Number, default: null },

  // Result color theme
  colorTheme: {
    type:    String,
    default: '#1565C0'
  },

  // Lock status
  isLocked: { type: Boolean, default: false },
  lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  lockedAt: { type: Date, default: null },

  // Pending edit request
  pendingEditRequest: {
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    requestedAt: { type: Date,   default: null },
    reason:      { type: String, default: null },
    status: {
      type:    String,
      enum:    ['pending', 'approved', 'rejected'],
      default: 'pending'
    }
  },

  // Kisne enter kiya
  enteredBy: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true
  },

}, { timestamps: true })

// Same student + exam + year dobara nahi
marksSchema.index(
  { collegeId: 1, studentId: 1, examType: 1, academicYear: 1 },
  { unique: true }
)

export default mongoose.model('Marks', marksSchema)