import Homework from '../models/Homework.model.js'
import Teacher from '../models/Teacher.model.js'
import Class from '../models/Class.model.js'

// ─────────────────────────────────────────
// Helper: Teacher ka class access check
// ─────────────────────────────────────────
const getTeacherClassAccess = async (userId, collegeId, classId) => {
  const teacher = await Teacher.findOne({ userId, collegeId })
  if (!teacher) return false

  const isClassTeacher = teacher.assignedClassId?.toString() === classId
  return isClassTeacher
}

// ─────────────────────────────────────────
// @route   POST /api/homework
// @desc    Homework add karo
// @access  Teacher only
// ─────────────────────────────────────────
export const addHomework = async (req, res) => {
  try {
    const {
      classId,
      title,
      description,
      subject,
      dueDate,
      academicYear
    } = req.body
    const { collegeId, userId } = req.user

    // ── Teacher ka is class par access hai? ──
    const hasAccess = await getTeacherClassAccess(userId, collegeId, classId)
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        msg:     'Sirf is class ke teacher homework dal sakte hain'
      })
    }

    // ── Class exist karti hai? ──
    const classData = await Class.findOne({ _id: classId, collegeId, status: 'active' })
    if (!classData) {
      return res.status(404).json({ success: false, msg: 'Class nahi mili' })
    }

    // ── Due date past mein nahi honi chahiye ──
    if (new Date(dueDate) < new Date()) {
      return res.status(400).json({
        success: false,
        msg:     'Due date past mein nahi ho sakti'
      })
    }

    const homework = await Homework.create({
      collegeId,
      classId,
      teacherId: userId,
      title:       title.trim(),
      description: description?.trim() ?? null,
      subject:     subject.trim(),
      dueDate,
      academicYear,
    })

    return res.status(201).json({
      success: true,
      msg:     'Homework add ho gaya!',
      data:    homework
    })

  } catch (error) {
    console.error('❌ addHomework error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/homework/:classId
// @desc    Class ka homework dekho
// @access  Teacher + Student
// ─────────────────────────────────────────
export const getHomeworkByClass = async (req, res) => {
  try {
    const { classId }   = req.params
    const { collegeId, userId, role } = req.user

    // ── Student sirf apni class ka dekhe ──
    if (role === 'student') {
      const Student = (await import('../models/Student.model.js')).default
      const student = await Student.findOne({
        userId,
        collegeId,
        classId,
        status: 'active'
      })
      if (!student) {
        return res.status(403).json({
          success: false,
          msg:     'Sirf apni class ka homework dekh sakte hain'
        })
      }
    }

    const homework = await Homework.find({ collegeId, classId })
      .populate('teacherId', 'name')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      total:   homework.length,
      data:    homework
    })

  } catch (error) {
    console.error('❌ getHomeworkByClass error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   DELETE /api/homework/:homeworkId
// @desc    Homework delete karo
// @access  Teacher (sirf apna) + Principal
// ─────────────────────────────────────────
export const deleteHomework = async (req, res) => {
  try {
    const { homeworkId }        = req.params
    const { collegeId, userId, role } = req.user

    const homework = await Homework.findOne({ _id: homeworkId, collegeId })
    if (!homework) {
      return res.status(404).json({ success: false, msg: 'Homework nahi mila' })
    }

    // Teacher sirf apna homework delete kare
    if (role === 'teacher' && homework.teacherId.toString() !== userId) {
      return res.status(403).json({
        success: false,
        msg:     'Sirf apna homework delete kar sakte hain'
      })
    }

    await homework.deleteOne()

    return res.status(200).json({
      success: true,
      msg:     'Homework delete ho gaya!'
    })

  } catch (error) {
    console.error('❌ deleteHomework error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}