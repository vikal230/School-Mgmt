import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema({

  amount:        { type: Number, required: true },
  paymentDate:   { type: Date,   default: Date.now },
  paymentMode:   { type: String, enum: ['cash', 'online'], default: 'cash' },
  receiptNumber: { type: String, required: true },

  // Razorpay details (online payment ke liye)
  razorpayOrderId:   { type: String, default: null },
  razorpayPaymentId: { type: String, default: null },

  // Kis mahine ki fees hai (monthly ke liye)
  forMonth: { type: String, default: null }, // "2026-05"

  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }

}, { _id: true })

const studentFeeSchema = new mongoose.Schema({

  studentId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'Student',
    required: true
  },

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

  academicYear: { type: String, required: true },

  // Total fees kitni banti hai
  totalAmount: { type: Number, required: true },

  // Kitni pay ho gayi
  paidAmount: { type: Number, default: 0 },

  // Kitni baaki hai
  dueAmount: { type: Number, required: true },

  // Fee type
  feeType: {
    type:    String,
    enum:    ['yearly', 'monthly'],
    default: 'yearly'
  },

  // Payment history
  payments: [paymentSchema],

  // Status
  status: {
    type:    String,
    enum:    ['paid', 'partial', 'due'],
    default: 'due'
  }

}, { timestamps: true })

export default mongoose.model('StudentFee', studentFeeSchema)