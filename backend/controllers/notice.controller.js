import Notice from '../models/Notice.model.js'
import Teacher from '../models/Teacher.model.js'
import Class from '../models/Class.model.js'

// ─────────────────────────────────────────
// @route   POST /api/notices
// @desc    Notice create karo
// @access  Principal (school) + Teacher (class)
// ─────────────────────────────────────────
export const createNotice = async (req, res) => {
  try {
    const { title, message, type, classId, priority } = req.body
    const { collegeId, userId, role }                 = req.user

    // ── Teacher sirf class notice dal sake ──
    if (role === 'teacher') {
      if (type === 'school') {
        return res.status(403).json({
          success: false,
          msg:     'Teacher sirf class notice dal sakta hai — school notice Principal dalega'
        })
      }

      // Teacher ka us class par access hai?
      const teacher = await Teacher.findOne({ userId, collegeId })
      const hasAccess = teacher?.assignedClassId?.toString() === classId

      if (!hasAccess) {
        return res.status(403).json({
          success: false,
          msg:     'Sirf apni class ka notice dal sakte hain'
        })
      }
    }

    // ── Class notice ke liye classId zaroori ──
    if (type === 'class' && !classId) {
      return res.status(400).json({
        success: false,
        msg:     'Class notice ke liye classId zaroori hai'
      })
    }

    const notice = await Notice.create({
      collegeId,
      type,
      classId:   type === 'class' ? classId : null,
      createdBy: userId,
      title:     title.trim(),
      message:   message.trim(),
      priority:  priority ?? 'normal',
    })

    return res.status(201).json({
      success: true,
      msg:     'Notice create ho gaya!',
      data:    notice
    })

  } catch (error) {
    console.error('❌ createNotice error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/notices
// @desc    Notices dekho
// @access  All roles
// ─────────────────────────────────────────
export const getNotices = async (req, res) => {
  try {
    const { collegeId, userId, role } = req.user
    const { classId }                 = req.query

    let filter = { collegeId, isActive: true }

    if (role === 'student') {
      // Student → apni class + school notices
      const Student = (await import('../models/Student.model.js')).default
      const student = await Student.findOne({ collegeId, status: 'active' })
        .select('classId')

      filter = {
        collegeId,
        isActive: true,
        $or: [
          { type: 'school' },
          { type: 'class', classId: student?.classId }
        ]
      }
    } else if (role === 'teacher') {
      // Teacher → apni class + school notices
      const Teacher = (await import('../models/Teacher.model.js')).default
      const teacher = await Teacher.findOne({ userId, collegeId })

      filter = {
        collegeId,
        isActive: true,
        $or: [
          { type: 'school' },
          { type: 'class', classId: teacher?.assignedClassId }
        ]
      }
    } else if (classId) {
      // Principal class filter se dekhe
      filter = {
        collegeId,
        isActive: true,
        $or: [
          { type: 'school' },
          { type: 'class', classId }
        ]
      }
    }

    const notices = await Notice.find(filter)
      .populate('createdBy', 'name role')
      .populate('classId',   'className section')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      total:   notices.length,
      data:    notices
    })

  } catch (error) {
    console.error('❌ getNotices error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/notices/:noticeId
// @desc    Notice deactivate karo
// @access  Principal + Notice creator
// ─────────────────────────────────────────
export const deactivateNotice = async (req, res) => {
  try {
    const { noticeId }              = req.params
    const { collegeId, userId, role } = req.user

    const notice = await Notice.findOne({ _id: noticeId, collegeId })
    if (!notice) {
      return res.status(404).json({ success: false, msg: 'Notice nahi mila' })
    }

    // Sirf creator ya principal deactivate kar sake
    if (
      role !== 'principal' &&
      notice.createdBy.toString() !== userId
    ) {
      return res.status(403).json({
        success: false,
        msg:     'Sirf apna notice deactivate kar sakte hain'
      })
    }

    notice.isActive = false
    await notice.save()

    return res.status(200).json({
      success: true,
      msg:     'Notice deactivate ho gaya!'
    })

  } catch (error) {
    console.error('❌ deactivateNotice error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}