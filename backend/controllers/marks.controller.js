import Marks from "../models/Marks.model.js";
import Student from "../models/Student.model.js";
import Class from "../models/Class.model.js";
import ExamSetting from "../models/ExamSetting.model.js";
import Teacher from "../models/Teacher.model.js";

// ─────────────────────────────────────────
// Helper: Grade calculate karo
// ─────────────────────────────────────────
const calculateGrade = (percentage) => {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B+";
  if (percentage >= 60) return "B";
  if (percentage >= 50) return "C";
  if (percentage >= 33) return "D";
  return "F";
};

// ─────────────────────────────────────────
// Helper: Subject grade calculate karo
// ─────────────────────────────────────────
const calculateSubjectGrade = (obtained, total) => {
  const pct = (obtained / total) * 100;
  return calculateGrade(pct);
};

// ─────────────────────────────────────────
// Helper: Remarks
// ─────────────────────────────────────────
const getRemarks = (grade) => {
  const remarks = {
    "A+": "Outstanding",
    A: "Very Good",
    "B+": "Good",
    B: "Above Average",
    C: "Average",
    D: "Pass",
    F: "Fail",
  };
  return remarks[grade] ?? "N/A";
};

// ─────────────────────────────────────────
// @route   POST /api/marks/settings
// @desc    Passing percentage set karo
// @access  Principal only
// ─────────────────────────────────────────
export const setExamSettings = async (req, res) => {
  try {
    const { passingPercentage } = req.body;
    const { collegeId, userId } = req.user;

    const setting = await ExamSetting.findOneAndUpdate(
      { collegeId },
      { passingPercentage, setBy: userId },
      { upsert: true, new: true },
    );

    return res.status(200).json({
      success: true,
      msg: `Passing percentage ${passingPercentage}% set ho gaya!`,
      data: setting,
    });
  } catch (error) {
    console.error("❌ setExamSettings error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   POST /api/marks/enter
// @desc    Student ke marks enter karo
// @access  Teacher + Principal
// ─────────────────────────────────────────
export const enterMarks = async (req, res) => {
  try {
    const { studentId, classId, examType, academicYear, subjects, colorTheme } =
      req.body;
    const { collegeId, userId, role } = req.user;

    // ── Teacher sirf apni class ke marks enter kare ──
    if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId, collegeId });
      const isClassTeacher = teacher?.assignedClassId?.toString() === classId;
      if (!isClassTeacher) {
        return res.status(403).json({
          success: false,
          msg: "Sirf apni class ke marks enter kar sakte hain",
        });
      }
    }

    // ── Student exist karta hai? ──
    const student = await Student.findOne({
      _id: studentId,
      collegeId,
      status: "active",
    });
    if (!student) {
      return res.status(404).json({ success: false, msg: "Student nahi mila" });
    }

    // ── Pehle se marks hain? ──
    const existing = await Marks.findOne({
      collegeId,
      studentId,
      examType,
      academicYear,
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        msg: "Is exam ke marks pehle se enter hain — edit API use karo",
      });
    }

    // ── Passing percentage lo ──
    const setting = await ExamSetting.findOne({ collegeId });
    const passingPercentage = setting?.passingPercentage ?? 33;

    // ── Subjects ke saath grade + remarks calculate karo ──
    let totalMarks = 0;
    let marksObtained = 0;

    const processedSubjects = subjects.map((s) => {
      const grade = calculateSubjectGrade(s.marksObtained, s.totalMarks);
      const remarks = getRemarks(grade);
      totalMarks += s.totalMarks;
      marksObtained += s.marksObtained;
      return {
        subjectName: s.subjectName,
        totalMarks: s.totalMarks,
        marksObtained: s.marksObtained,
        grade,
        remarks,
      };
    });

    // ── Overall calculate karo ──
    const percentage = ((marksObtained / totalMarks) * 100).toFixed(2);
    const overallGrade = calculateGrade(Number(percentage));
    const result = Number(percentage) >= passingPercentage ? "pass" : "fail";
    // const nextClass    = result === 'pass' ? student.className + 1 : null
    const classData = await Class.findById(student.classId);
    const nextClass =
      result === "pass" ? (classData?.className ?? 0) + 1 : null;

    const marks = await Marks.create({
      collegeId,
      studentId,
      classId,
      academicYear,
      examType,
      subjects: processedSubjects,
      totalMarks,
      marksObtained,
      percentage: Number(percentage),
      overallGrade,
      passingPercentage,
      result,
      promotedToClass: nextClass,
      colorTheme: colorTheme ?? "#1565C0",
      enteredBy: userId,
      isLocked: false,
    });

    return res.status(201).json({
      success: true,
      msg: "Marks enter ho gaye!",
      data: marks,
    });
  } catch (error) {
    console.error("❌ enterMarks error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   PATCH /api/marks/:marksId/lock
// @desc    Result lock karo
// @access  Teacher + Principal
// ─────────────────────────────────────────
export const lockResult = async (req, res) => {
  try {
    const { marksId } = req.params;
    const { collegeId, userId } = req.user;

    const marks = await Marks.findOne({ _id: marksId, collegeId });
    if (!marks) {
      return res.status(404).json({ success: false, msg: "Marks nahi mile" });
    }

    if (marks.isLocked) {
      return res
        .status(400)
        .json({ success: false, msg: "Result pehle se lock hai" });
    }

    marks.isLocked = true;
    marks.lockedBy = userId;
    marks.lockedAt = new Date();
    await marks.save();

    return res.status(200).json({
      success: true,
      msg: "Result lock ho gaya!",
    });
  } catch (error) {
    console.error("❌ lockResult error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   PATCH /api/marks/:marksId/edit
// @desc    Principal directly marks edit kare
// @access  Principal only
// ─────────────────────────────────────────
export const editMarksByPrincipal = async (req, res) => {
  try {
    const { marksId } = req.params;
    const { subjectId, newMarks, reason } = req.body;
    const { collegeId, userId } = req.user;

    const marks = await Marks.findOne({ _id: marksId, collegeId });
    if (!marks) {
      return res.status(404).json({ success: false, msg: "Marks nahi mile" });
    }

    // Subject dhundo
    const subject = marks.subjects.id(subjectId);
    if (!subject) {
      return res.status(404).json({ success: false, msg: "Subject nahi mila" });
    }

    // Edit history save karo
    subject.editHistory.push({
      editedBy: userId,
      oldMarks: subject.marksObtained,
      newMarks,
      reason: reason ?? null,
    });

    subject.marksObtained = newMarks;
    subject.grade = calculateSubjectGrade(newMarks, subject.totalMarks);
    subject.remarks = getRemarks(subject.grade);

    // Overall recalculate karo
    let totalObtained = 0;
    let totalMax = 0;
    marks.subjects.forEach((s) => {
      totalObtained += s.marksObtained;
      totalMax += s.totalMarks;
    });

    marks.marksObtained = totalObtained;
    marks.percentage = Number(((totalObtained / totalMax) * 100).toFixed(2));
    marks.overallGrade = calculateGrade(marks.percentage);
    marks.result =
      marks.percentage >= marks.passingPercentage ? "pass" : "fail";

    marks.markModified("subjects");
    await marks.save();

    return res.status(200).json({
      success: true,
      msg: "Marks update ho gaye!",
      data: {
        percentage: marks.percentage,
        overallGrade: marks.overallGrade,
        result: marks.result,
      },
    });
  } catch (error) {
    console.error("❌ editMarksByPrincipal error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   POST /api/marks/:marksId/edit-request
// @desc    Teacher edit request bheje (locked result)
// @access  Teacher only
// ─────────────────────────────────────────
export const requestMarksEdit = async (req, res) => {
  try {
    const { marksId } = req.params;
    const { reason } = req.body;
    const { collegeId, userId } = req.user;

    const marks = await Marks.findOne({ _id: marksId, collegeId });
    if (!marks) {
      return res.status(404).json({ success: false, msg: "Marks nahi mile" });
    }

    if (!marks.isLocked) {
      return res.status(400).json({
        success: false,
        msg: "Result lock nahi hai — seedha edit karo",
      });
    }

    if (marks.pendingEditRequest?.status === "pending") {
      return res.status(400).json({
        success: false,
        msg: "Pehle se ek request pending hai",
      });
    }

    marks.pendingEditRequest = {
      requestedBy: userId,
      requestedAt: new Date(),
      reason: reason ?? null,
      status: "pending",
    };

    await marks.save();

    return res.status(200).json({
      success: true,
      msg: "Edit request Principal ke paas bhej di gayi!",
    });
  } catch (error) {
    console.error("❌ requestMarksEdit error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   PATCH /api/marks/:marksId/approve-edit
// @desc    Principal edit request approve kare — result unlock ho
// @access  Principal only
// ─────────────────────────────────────────
export const approveMarksEdit = async (req, res) => {
  try {
    const { marksId } = req.params;
    const { collegeId, userId } = req.user;

    const marks = await Marks.findOne({ _id: marksId, collegeId });
    if (!marks) {
      return res.status(404).json({ success: false, msg: "Marks nahi mile" });
    }

    if (marks.pendingEditRequest?.status !== "pending") {
      return res
        .status(400)
        .json({ success: false, msg: "Koi pending request nahi hai" });
    }

    // Unlock karo
    marks.isLocked = false;
    marks.lockedBy = null;
    marks.lockedAt = null;
    marks.pendingEditRequest.status = "approved";

    await marks.save();

    return res.status(200).json({
      success: true,
      msg: "Result unlock ho gaya! Ab edit kar sakte hain.",
    });
  } catch (error) {
    console.error("❌ approveMarksEdit error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   GET /api/marks/student/:studentId
// @desc    Student ka result dekho
// @access  All roles
// ─────────────────────────────────────────
export const getStudentResult = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { examType, academicYear } = req.query;
    const { collegeId } = req.user;

    const filter = { collegeId, studentId };
    if (examType) filter.examType = examType;
    if (academicYear) filter.academicYear = academicYear;

    const results = await Marks.find(filter)
      .populate("studentId", "name studentUniqueId gender")
      .populate("classId", "className section")
      .populate("enteredBy", "name role")
      .sort({ createdAt: -1 });

    if (!results.length) {
      return res
        .status(404)
        .json({ success: false, msg: "Koi result nahi mila" });
    }

    return res.status(200).json({
      success: true,
      total: results.length,
      data: results,
    });
  } catch (error) {
    console.error("❌ getStudentResult error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};

// ─────────────────────────────────────────
// @route   GET /api/marks/class/:classId
// @desc    Ek class ke saare students ka result
// @access  Teacher + Principal
// ─────────────────────────────────────────
export const getClassResult = async (req, res) => {
  try {
    const { classId } = req.params;
    const { examType, academicYear } = req.query;
    const { collegeId } = req.user;

    const filter = { collegeId, classId };
    if (examType) filter.examType = examType;
    if (academicYear) filter.academicYear = academicYear;

    const results = await Marks.find(filter)
      .populate("studentId", "name studentUniqueId gender")
      .sort({ percentage: -1 });

    // Rank calculate karo
    results.forEach((r, index) => {
      r.rank = index + 1;
    });

    return res.status(200).json({
      success: true,
      total: results.length,
      data: results,
    });
  } catch (error) {
    console.error("❌ getClassResult error:", error.message);
    return res.status(500).json({ success: false, msg: "Server error" });
  }
};
