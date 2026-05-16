// import mongoose from 'mongoose'

// // Jab class promote hoti hai to purana data yahan save hota hai
// const classArchiveSchema = new mongoose.Schema({

//   // Original class reference
//   collegeId:    { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
//   className:    { type: Number, required: true },
//   section:      { type: String, required: true },
//   academicYear: { type: String, required: true },

//   // Us year ka class teacher
//   classTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

//   // Us class ke saare students ka snapshot
//   students: [
//     {
//       studentId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
//       name:        { type: String },
//       gender:      { type: String },
//       rollNumber:  { type: String },
//       subjects:    [{ type: String }],
//       stream:      { type: String, default: null },
//       status:      { type: String }, // active, left, alumni
//     }
//   ],

//   // Promote karne wala
//   promotedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//   promotedAt: { type: Date, default: Date.now },

// }, { timestamps: true })

// export default mongoose.model('ClassArchive', classArchiveSchema)






import mongoose from 'mongoose'

const classArchiveSchema = new mongoose.Schema({

  // ── College & Class Info ──
  collegeId:    { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true },
  className:    { type: Number, required: true },
  section:      { type: String, required: true },
  academicYear: { type: String, required: true },

  // ── Class Teacher Us Saal Ka ──
  classTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

  // ── Us Saal Ke Saare Students Ka Snapshot ──
  students: [{
    studentId:       { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
    studentUniqueId: { type: String },
    name:            { type: String },
    gender:          { type: String },
    board:           { type: String },
    subjects:        [{ type: String }],
    stream:          { type: String, default: null },
    status:          { type: String }, // active, left, alumni
    leftAt:          { type: Date,   default: null },
  }],

  // ── Name Cut Students ──
  // Jo is saal is class se naam cut karwaya
  removedStudents: [{
    studentId:       { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
    studentUniqueId: { type: String },
    name:            { type: String },
    gender:          { type: String },
    removedAt:       { type: Date, default: Date.now },
    removedReason:   { type: String, default: null },
  }],

  // ── Promote Info ──
  promotedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  promotedAt: { type: Date, default: Date.now },

}, { timestamps: true })

// Same college + class + section + year dobara nahi
classArchiveSchema.index(
  { collegeId: 1, className: 1, section: 1, academicYear: 1 },
  { unique: true }
)

export default mongoose.model('ClassArchive', classArchiveSchema)

