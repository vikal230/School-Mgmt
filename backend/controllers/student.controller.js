import bcrypt from "bcryptjs";
import Student from "../models/Student.model.js";
import User from "../models/User.model.js";
import Class from "../models/Class.model.js";
import College from "../models/College.model.js";
import ClassArchive from "../models/ClassArchive.model.js";

// ─────────────────────────────────────────
// Helper: Unique Student ID generate karo
// Format: ABC-2025-0001
// ─────────────────────────────────────────
const generateStudentId = async (collegeId) => {
  const college = await College.findById(collegeId);
  const shortName = college.name.substring(0, 3).toUpperCase();
  const year = new Date().getFullYear();
  const count = await Student.countDocuments({ collegeId });
  const number = String(count + 1).padStart(4, "0");
  return `${shortName}-${year}-${number}`;
};

// ─────────────────────────────────────────
// Helper: Class 9-10 ke subjects gender se
// ─────────────────────────────────────────
const getDefaultSubjects = (className, gender, useHomeScience, hasUrdu) => {
  // Class 1-8: koi subjects nahi
  if (className <= 8) return [];

  // Class 9 & 10
  if (className === 9 || className === 10) {
    const base = ["English", "Hindi", "Science", "Drawing", "Samajik Vigyan"];

    // Female: Math ya Home Science
    if (gender === "female" && useHomeScience) {
      base.push("Home Science");
    } else {
      base.push("Math");
    }

    // Urdu optional
    if (hasUrdu) base.push("Urdu");

    return base;
  }

  // Class 11 & 12: stream se aayenge — yahan empty
  return [];
};

// ─────────────────────────────────────────
// Helper: Stream ke subjects
// ─────────────────────────────────────────
const getStreamSubjects = (stream) => {
  const streamMap = {
    PCM: ["Physics", "Chemistry", "Math", "English", "Hindi"],
    PCB: ["Physics", "Chemistry", "Biology", "English", "Hindi"],
    Commerce: ["Accounts", "Business Studies", "Economics", "English", "Hindi"],
    Arts: ["History", "Geography", "Political Science", "English", "Hindi"],
    Urdu: ["Urdu", "English", "Hindi", "Islamic Studies"],
  };
  return streamMap[stream] ?? [];
};

// ─────────────────────────────────────────
// @route   POST /api/admin/students
// @desc    Naya student add karna
// @access  Principal + Teacher
// ─────────────────────────────────────────
export const addStudent = async (req, res) => {
  try {
    const {
      name,
      gender,
      dateOfBirth,
      phone,
      parentPhone,
      address,
      board,
      classId,
      academicYear,
      useHomeScience, // Female ke liye — true/false
      hasUrdu, // Class 9-10 ke liye
      stream, // Class 11-12 ke liye
    } = req.body;

    const { collegeId } = req.user;

    // ── Class exist karti hai college mein? ──
    const classData = await Class.findOne({
      _id: classId,
      collegeId,
      status: "active",
    });
    if (!classData) {
      return res.status(404).json({ success: false, msg: "Class nahi mili" });
    }

    // ── Subjects decide karo ──
    let subjects = [];

    if (classData.className >= 1 && classData.className <= 8) {
      subjects = []; // Class 1-8: no subjects
    } else if (classData.className === 9 || classData.className === 10) {
      subjects = getDefaultSubjects(
        classData.className,
        gender,
        useHomeScience,
        hasUrdu,
      );
    } else if (classData.className === 11 || classData.className === 12) {
      if (!stream) {
        return res.status(400).json({
          success: false,
          msg: "Class 11-12 ke liye stream select karna zaroori hai",
        });
      }
      subjects = getStreamSubjects(stream);
    }

    // ── Unique Student ID generate karo ──
    const studentUniqueId = await generateStudentId(collegeId);

    // ── Auto password: naam ke pehle 4 letters + parent phone ke aakhri 4 ──
    const rawPassword = `${name.substring(0, 4).toLowerCase()}${parentPhone.slice(-4)}`;
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    // ── Student banao ──
    const student = await Student.create({
      name,
      gender,
      dateOfBirth,
      phone: phone ?? null,
      parentPhone,
      address: address ?? null,
      board,
      studentUniqueId,
      password: hashedPassword,
      collegeId,
      classId,
      academicYear,
      subjects,
      stream: stream ?? null,
      hasUrdu: hasUrdu ?? false,
      status: "active",
    });

    return res.status(201).json({
      success: true,
      msg: `${name} ka admission ho gaya!`,
      data: {
        studentUniqueId,
        name,
        gender,
        board,
        className: classData.className,
        section: classData.section,
        subjects,
        stream: stream ?? null,
        password: rawPassword, // Sirf pehli baar dikhao
      },
    });
  } catch (error) {
    console.error("❌ addStudent error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   GET /api/admin/students/:classId
// @desc    Ek class ke saare students
// @access  Principal + Teacher
// ─────────────────────────────────────────
// export const getStudentsByClass = async (req, res) => {
//   try {
//     const { classId }   = req.params
//     const { collegeId } = req.user

//     const students = await Student.find({
//       classId,
//       collegeId,
//       status: 'active'
//     }).sort({ name: 1 })

//     return res.status(200).json({
//       success: true,
//       total:   students.length,
//       data:    students
//     })

//   } catch (error) {
//     console.error('❌ getStudentsByClass error:', error.message)
//     return res.status(500).json({ success: false, msg: 'Server error' })
//   }
// }

export const getStudentsByClass = async (req, res) => {
  try {
    const { classId } = req.params;
    const { collegeId } = req.user;

    // Sirf active students aayenge — left wale nahi
    const students = await Student.find({
      classId,
      collegeId,
      status: "active",
    })
      .select("-password")
      .sort({ name: 1 });

    return res.status(200).json({
      success: true,
      total: students.length,
      data: students,
    });
  } catch (error) {
    console.error("❌ getStudentsByClass error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   GET /api/admin/students/detail/:studentId
// @desc    Ek student ki poori detail
// @access  Principal + Teacher
// ─────────────────────────────────────────
export const getStudentDetail = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { collegeId } = req.user;

    const student = await Student.findOne({ _id: studentId, collegeId })
      .select("-password")
      .populate("classId", "className section academicYear");

    if (!student) {
      return res.status(404).json({ success: false, msg: "Student nahi mila" });
    }

    return res.status(200).json({ success: true, data: student });
  } catch (error) {
    console.error("❌ getStudentDetail error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   PATCH /api/admin/students/:studentId/subjects
// @desc    Principal directly subjects change kare
// @access  Principal only
// ─────────────────────────────────────────
export const updateSubjectsByPrincipal = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { subjects, stream, reason } = req.body;
    const { collegeId, userId } = req.user;

    const student = await Student.findOne({ _id: studentId, collegeId });
    if (!student) {
      return res.status(404).json({ success: false, msg: "Student nahi mila" });
    }

    // History mein purana data save karo
    student.subjectChangeHistory.push({
      changedBy: userId,
      oldSubjects: student.subjects,
      newSubjects: subjects ?? student.subjects,
      oldStream: student.stream,
      newStream: stream ?? student.stream,
      reason: reason ?? null,
      status: "approved",
    });

    // Update karo
    if (subjects) student.subjects = subjects;
    if (stream) student.stream = stream;

    await student.save();

    return res.status(200).json({
      success: true,
      msg: "Subjects update ho gaye!",
      data: {
        subjects: student.subjects,
        stream: student.stream,
      },
    });
  } catch (error) {
    console.error("❌ updateSubjectsByPrincipal error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   POST /api/admin/students/:studentId/request-subject-change
// @desc    Teacher subject change request kare
// @access  Teacher only
// ─────────────────────────────────────────
export const requestSubjectChange = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { newSubjects, newStream, reason } = req.body;
    const { collegeId, userId } = req.user;

    const student = await Student.findOne({ _id: studentId, collegeId });
    if (!student) {
      return res.status(404).json({ success: false, msg: "Student nahi mila" });
    }

    // Pehle se koi pending request to nahi?
    if (student.pendingSubjectChange?.status === "pending") {
      return res.status(400).json({
        success: false,
        msg: "Pehle se ek request pending hai — Principal se approve kerwao",
      });
    }

    // Request save karo
    student.pendingSubjectChange = {
      requestedBy: userId,
      requestedAt: new Date(),
      newSubjects: newSubjects ?? student.subjects,
      newStream: newStream ?? student.stream,
      reason: reason ?? null,
      status: "pending",
    };

    await student.save();

    return res.status(200).json({
      success: true,
      msg: "Subject change request Principal ke paas bhej di gayi!",
    });
  } catch (error) {
    console.error("❌ requestSubjectChange error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   PATCH /api/admin/students/:studentId/approve-subject-change
// @desc    Principal teacher ki request approve kare
// @access  Principal only
// ─────────────────────────────────────────
// export const approveSubjectChange = async (req, res) => {
//   try {
//     const { studentId } = req.params
//     const { collegeId, userId } = req.user

//     const student = await Student.findOne({ _id: studentId, collegeId })
//     if (!student) {
//       return res.status(404).json({ success: false, msg: 'Student nahi mila' })
//     }

//     const pending = student.pendingSubjectChange
//     if (!pending || pending.status !== 'pending') {
//       return res.status(400).json({ success: false, msg: 'Koi pending request nahi hai' })
//     }

//     // History mein save karo
//     student.subjectChangeHistory.push({
//       changedBy:   userId,
//       oldSubjects: student.subjects,
//       newSubjects: pending.newSubjects,
//       oldStream:   student.stream,
//       newStream:   pending.newStream,
//       reason:      pending.reason,
//       status:      'approved'
//     })

//     // Apply karo
//     student.subjects                  = pending.newSubjects
//     student.stream                    = pending.newStream
//     student.pendingSubjectChange.status = 'approved'

//     await student.save()

//     return res.status(200).json({
//       success: true,
//       msg:     'Subject change approve ho gaya!',
//       data: {
//         subjects: student.subjects,
//         stream:   student.stream
//       }
//     })

//   } catch (error) {
//     console.error('❌ approveSubjectChange error:', error.message)
//     return res.status(500).json({ success: false, msg: 'Server error' })
//   }
// }

export const approveSubjectChange = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { collegeId, userId } = req.user;

    const student = await Student.findOne({ _id: studentId, collegeId });
    if (!student) {
      return res.status(404).json({ success: false, msg: "Student nahi mila" });
    }

    const pending = student.pendingSubjectChange;
    if (!pending || pending.status !== "pending") {
      return res
        .status(400)
        .json({ success: false, msg: "Koi pending request nahi hai" });
    }

    // Debug — dekho kya aa raha hai pending mein
    console.log("Pending Subject Change:", pending);

    // History mein save karo
    student.subjectChangeHistory.push({
      changedBy: userId,
      oldSubjects: student.subjects,
      newSubjects: pending.newSubjects,
      oldStream: student.stream,
      newStream: pending.newStream ?? null,
      reason: pending.reason ?? null,
      status: "approved",
    });

    // Apply karo — sirf tab update karo jab value ho
    if (pending.newSubjects && pending.newSubjects.length > 0) {
      student.subjects = pending.newSubjects;
    }
    if (pending.newStream) {
      student.stream = pending.newStream;
    }

    student.pendingSubjectChange.status = "approved";

    // markModified lagao — nested object update ke liye zaroori
    student.markModified("pendingSubjectChange");
    student.markModified("subjects");

    await student.save();

    return res.status(200).json({
      success: true,
      msg: "Subject change approve ho gaya!",
      data: {
        subjects: student.subjects,
        stream: student.stream,
      },
    });
  } catch (error) {
    console.error("❌ approveSubjectChange error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   PATCH /api/admin/students/:studentId/remove
// @desc    Student ka naam school se kaat do
// @access  Principal only
// ─────────────────────────────────────────
export const removeStudent = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { reason } = req.body;
    const { collegeId, userId } = req.user;

    const student = await Student.findOne({ _id: studentId, collegeId });
    if (!student) {
      return res.status(404).json({ success: false, msg: "Student nahi mila" });
    }

    const classData = await Class.findById(student.classId);

    // Student ko left mark karo
    student.status = "left";
    student.leftAt = new Date();
    student.leftReason = reason ?? null;
    await student.save();

    // ClassArchive mein removed students mein save karo
    // Year + Class wise record
    let archive = await ClassArchive.findOne({
      collegeId,
      className: classData.className,
      section: classData.section,
      academicYear: student.academicYear,
    });

    // Agar archive nahi hai to banao
    if (!archive) {
      archive = await ClassArchive.create({
        collegeId,
        className: classData.className,
        section: classData.section,
        academicYear: student.academicYear,
        promotedBy: userId,
      });
    }

    // Removed students mein add karo
    archive.removedStudents.push({
      studentId: student._id,
      studentUniqueId: student.studentUniqueId,
      name: student.name,
      gender: student.gender,
      removedAt: new Date(),
      removedReason: reason ?? null,
    });

    await archive.save();

    return res.status(200).json({
      success: true,
      msg: `${student.name} ka naam school se kat gaya. Record archive mein save hai.`,
    });
  } catch (error) {
    console.error("❌ removeStudent error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   GET /api/admin/archives/:academicYear/:className/:section
// @desc    Kisi bhi year + class ke removed students dekho
// @access  Principal only
// ─────────────────────────────────────────
export const getRemovedStudents = async (req, res) => {
  try {
    const { academicYear, className, section } = req.params;
    const { collegeId } = req.user;

    const archive = await ClassArchive.findOne({
      collegeId,
      className: Number(className),
      section: section.toUpperCase(),
      academicYear,
    });

    if (!archive) {
      return res.status(404).json({
        success: false,
        msg: "Is year + class ka koi archive record nahi mila",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        academicYear,
        className,
        section,
        removedStudents: archive.removedStudents,
      },
    });
  } catch (error) {
    console.error("❌ getRemovedStudents error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};
