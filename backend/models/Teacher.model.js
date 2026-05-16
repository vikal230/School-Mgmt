import mongoose from 'mongoose'

// ─────────────────────────────────────────
// Salary History — jab bhi salary change ho
// ─────────────────────────────────────────
const salaryHistorySchema = new mongoose.Schema({
  changedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  changedAt:  { type: Date, default: Date.now },
  oldAmount:  { type: Number },
  newAmount:  { type: Number },
  reason:     { type: String, default: null }
}, { _id: false })

// ─────────────────────────────────────────
// Main Teacher Schema
// ─────────────────────────────────────────
const teacherSchema = new mongoose.Schema({

  // User account reference
  userId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true
  },

  // College reference
  collegeId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'College',
    required: true
  },

  // Assigned class (classTeacher wali)
  assignedClassId: {
    type:    mongoose.Schema.Types.ObjectId,
    ref:     'Class',
    default: null
  },

  // Multiple subjects assign ho sakte hain
  subjects: [{ type: String, trim: true }],

  // ── Salary ──
  salaryType: {
    type:    String,
    enum:    ['monthly', 'perDay'],
    default: 'monthly'
  },

  // Monthly ya per day rate
  salaryAmount: { type: Number, default: 0 },

  // Salary change ki history
  salaryHistory: [salaryHistorySchema],

  // ── Status ──
  isActive: { type: Boolean, default: true },

  // Jab teacher ne school chhoda
  leftAt:     { type: Date,   default: null },
  leftReason: { type: String, default: null },

  // ── Substitute Access ──
  // Ek din ke liye kisi aur class ka access
  substituteAccess: [{
    classId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
    date:     { type: String }, // "2025-05-10"
    givenBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],

}, { timestamps: true })

export default mongoose.model('Teacher', teacherSchema)