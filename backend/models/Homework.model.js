import mongoose from 'mongoose'

const homeworkSchema = new mongoose.Schema({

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

  teacherId: {
    type:     mongoose.Schema.Types.ObjectId,
    ref:      'User',
    required: true
  },

  // Homework title
  title: {
    type:     String,
    required: true,
    trim:     true,
    maxlength: 200
  },

  // Description ya instructions
  description: {
    type:    String,
    default: null,
    trim:    true
  },

  // Subject
  subject: {
    type:     String,
    required: true,
    trim:     true
  },

  // PDF file path (agar upload kiya)
  fileUrl: {
    type:    String,
    default: null
  },

  // Due date
  dueDate: {
    type:     Date,
    required: true
  },

  academicYear: {
    type:     String,
    required: true
  },

}, { timestamps: true })

export default mongoose.model('Homework', homeworkSchema)