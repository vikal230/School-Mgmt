import mongoose from 'mongoose'

const examSettingSchema = new mongoose.Schema({

  collegeId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'College',
    required: true,
    unique:   true
  },

  // Passing percentage — same sabke liye
  passingPercentage: { type: Number, default: 33 },

  // Kisne set kiya
  setBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

}, { timestamps: true })

export default mongoose.model('ExamSetting', examSettingSchema)