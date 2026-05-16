// import mongoose from 'mongoose'

// // ─────────────────────────────────────────
// // Subject schema — 9th to 12th ke liye
// // ─────────────────────────────────────────
// const subjectSchema = new mongoose.Schema({

//   subjectName: { type: String, required: true },

//   // Kis ne add/edit kiya
//   addedBy: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref:  'User'
//   },

//   // Kab add/edit hua
//   updatedAt: { type: Date, default: Date.now }

// }, { _id: false })

// // ─────────────────────────────────────────
// // Subject change history — track karne ke liye
// // ─────────────────────────────────────────
// const subjectChangeSchema = new mongoose.Schema({

//   changedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//   changedAt:   { type: Date, default: Date.now },
//   oldSubjects: [{ type: String }],
//   newSubjects: [{ type: String }],
//   oldStream:   { type: String, default: null },
//   newStream:   { type: String, default: null },
//   reason:      { type: String, default: null },

//   // Teacher ne change kiya to pending rahega
//   status: {
//     type:    String,
//     enum:    ['approved', 'pending'],
//     default: 'approved'
//   }

// }, { _id: false })

// // ─────────────────────────────────────────
// // Main Student Schema
// // ─────────────────────────────────────────
// const studentSchema = new mongoose.Schema({

//   // ── Basic Info ──
//   name:        { type: String, required: true, trim: true },
//   gender:      { type: String, enum: ['male', 'female', 'other'], required: true },
//   dateOfBirth: { type: Date,   required: true },
//   phone:       { type: String, default: null },
//   parentPhone: { type: String, required: true },
//   address:     { type: String, default: null },

//   // ── Login Credentials ──
//   studentId: { type: String, required: true, unique: true }, // Auto-generated
//   password:  { type: String, required: true },

//   // ── College & Class Reference ──
//   collegeId: {
//     type:     mongoose.Schema.Types.ObjectId,
//     ref:      'College',
//     required: true
//   },
//   classId: {
//     type:     mongoose.Schema.Types.ObjectId,
//     ref:      'Class',
//     required: true
//   },

//   // ── Subjects (sirf Class 9 to 12 ke liye) ──
//   // Class 1-8 ke liye ye empty rahega
//   subjects: [subjectSchema],

//   // ── Stream (sirf Class 11 & 12 ke liye) ──
//   stream: {
//     type:    String,
//     enum:    ['PCM', 'PCB', 'Commerce', 'Arts', 'Urdu', null],
//     default: null
//   },

//   // ── Urdu Option (Class 9 & 10 ke liye) ──
//   hasUrdu: { type: Boolean, default: false },

//   // ── Subject Change History ──
//   subjectChangeHistory: [subjectChangeSchema],

//   // ── Admission Info ──
//   admissionDate: { type: Date, default: Date.now },

//   // ── Student Status ──
//   status: {
//     type:    String,
//     enum:    ['active', 'left', 'alumni'],
//     default: 'active'
//   },

//   // ── Jab student ne school chhoda ──
//   leftAt:     { type: Date,   default: null },
//   leftReason: { type: String, default: null },

// }, { timestamps: true })

// export default mongoose.model('Student', studentSchema)






import mongoose from 'mongoose'

// ─────────────────────────────────────────
// Subject Change History
// ─────────────────────────────────────────
const subjectChangeSchema = new mongoose.Schema({
  changedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  changedAt:   { type: Date, default: Date.now },
  oldSubjects: [{ type: String }],
  newSubjects: [{ type: String }],
  oldStream:   { type: String, default: null },
  newStream:   { type: String, default: null },
  reason:      { type: String, default: null },
  status: {
    type:    String,
    enum:    ['approved', 'pending'],
    default: 'approved'
  }
}, { _id: false })

// ─────────────────────────────────────────
// Main Student Schema
// ─────────────────────────────────────────
const studentSchema = new mongoose.Schema({

  // ── Basic Info ──
  name:        { type: String, required: true, trim: true },
  gender:      { type: String, enum: ['male', 'female', 'other'], required: true },
  dateOfBirth: { type: Date,   required: true },
  phone:       { type: String, default: null },
  parentPhone: { type: String, required: true },
  address:     { type: String, default: null },
  photo:       { type: String, default: null },

  // ── India Boards ──
  board: {
    type: String,
    enum: [
      'UP Board',
      'MP Board',
      'Bihar Board',
      'Rajasthan Board',
      'Uttarakhand Board',
      'Haryana Board',
      'Punjab Board',
      'Maharashtra Board',
      'Gujarat Board',
      'CBSE',
      'ICSE',
      'Other'
    ],
    required: true
  },

  // ── Login Credentials ──
  // Format: ABC-2025-0001
  studentUniqueId: { type: String, required: true, unique: true },
  password:        { type: String, required: true },

  // ── College & Class Reference ──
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

  // ── Academic Year ──
  // Jis year mein is class mein hai
  academicYear: { type: String, required: true },

  // ── Subjects ──
  // Class 1-8: empty rahega
  // Class 9-12: subjects honge
  subjects: [{ type: String, trim: true }],

  // ── Stream ──
  // Sirf Class 11 & 12 ke liye
  stream: {
    type:    String,
    enum:    ['PCM', 'PCB', 'Commerce', 'Arts', 'Urdu', null],
    default: null
  },

  // ── Urdu Option ──
  // Class 9 & 10 ke liye
  hasUrdu: { type: Boolean, default: false },

  // ── Subject Change History ──
  subjectChangeHistory: [subjectChangeSchema],

  // ── Pending Subject Change Request ──
  // Teacher ne request ki hai — Principal approve kare
  pendingSubjectChange: {
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    requestedAt: { type: Date,   default: null },
    newSubjects: [{ type: String }],
    newStream:   { type: String, default: null },
    reason:      { type: String, default: null },
    status: {
      type:    String,
      enum:    ['pending', 'approved', 'rejected'],
      default: 'pending'
    }
  },

  // ── Admission Info ──
  admissionDate: { type: Date, default: Date.now },

  // ── Student Status ──
  status: {
    type:    String,
    enum:    ['active', 'left', 'alumni'],
    default: 'active'
  },

  // ── Name Cut Info ──
  leftAt:     { type: Date,   default: null },
  leftReason: { type: String, default: null },

}, { timestamps: true })

export default mongoose.model('Student', studentSchema)