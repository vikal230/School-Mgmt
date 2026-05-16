// import mongoose from "mongoose";

// const userSchema = new mongoose.Schema(
//   {
//     name: { type: String, required: true },
//     email: { type: String, required: true, unique: true },
//     password: { type: String, required: true },
//     role: {
//       type: String,
//       enum: ["superAdmin", "principal", "teacher", "student"],
//       required: true,
//     },
//     collegeId: { type: mongoose.Schema.Types.ObjectId, ref: "College" },
//   },
//   { timestamps: true },
// );

// export default mongoose.model("User", userSchema);



import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({

  name:     { type: String, required: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  phone:    { type: String, default: null },
  password: { type: String, required: true },

  role: {
    type:     String,
    enum:     ['superAdmin', 'principal', 'teacher', 'student'],
    required: true
  },

  // Har user kisi na kisi college se belong karta hai
  // (SuperAdmin ke liye null hoga)
  collegeId: {
    type:    mongoose.Schema.Types.ObjectId,
    ref:     'College',
    default: null
  },

  // SuperAdmin approve karne ke baad true hoga
  isActive: { type: Boolean, default: false },

}, { timestamps: true })

export default mongoose.model('User', userSchema)