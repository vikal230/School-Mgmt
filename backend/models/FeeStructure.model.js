import mongoose from 'mongoose'

const feeStructureSchema = new mongoose.Schema({

  collegeId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'College',
    required: true
  },

  // Kis class ki fees hai
  className: {
    type:     Number,
    required: true,
    min:      1,
    max:      12
  },

  academicYear: {
    type:     String,
    required: true
  },

  // Yearly ya Monthly
  feeType: {
    type:    String,
    enum:    ['yearly', 'monthly'],
    default: 'yearly'
  },

  // Total amount
  amount: {
    type:     Number,
    required: true
  },

  // Amount change history
  amountHistory: [{
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedAt: { type: Date, default: Date.now },
    oldAmount: { type: Number },
    newAmount: { type: Number },
    reason:    { type: String, default: null }
  }]

}, { timestamps: true })

// Same college + class + year ki fees dobara nahi
feeStructureSchema.index(
  { collegeId: 1, className: 1, academicYear: 1 },
  { unique: true }
)

export default mongoose.model('FeeStructure', feeStructureSchema)