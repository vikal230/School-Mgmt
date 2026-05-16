import bcrypt from 'bcryptjs'
import User from '../models/User.model.js'
import Teacher from '../models/Teacher.model.js'
import Class from '../models/Class.model.js'

// ─────────────────────────────────────────
// Helper: Unique studentId jaise teacher ko
// bhi ek employee ID generate karo
// Format: ABC-TCH-0001
// ─────────────────────────────────────────
const generateEmployeeId = async (collegeShortName) => {
  const prefix = `${collegeShortName.toUpperCase()}-TCH`
  const count  = await Teacher.countDocuments()
  const number = String(count + 1).padStart(4, '0')
  return `${prefix}-${number}`
}

// ─────────────────────────────────────────
// @route   POST /api/admin/teachers
// @desc    Naya teacher add karna
// @access  Principal only
// ─────────────────────────────────────────
export const addTeacher = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      subjects,
      salaryType,
      salaryAmount,
      collegeShortName
    } = req.body

    const { collegeId } = req.user

    // ── Duplicate email check ──
    const emailExists = await User.findOne({ email })
    if (emailExists) {
      return res.status(400).json({
        success: false,
        msg:     'Is email se account pehle se exist karta hai'
      })
    }

    // ── Duplicate phone check ──
    const phoneExists = await User.findOne({ phone })
    if (phoneExists) {
      return res.status(400).json({
        success: false,
        msg:     'Is phone number se account pehle se exist karta hai'
      })
    }

    // ── Auto password generate karo ──
    const rawPassword    = `Teacher@${phone.slice(-4)}`
    const hashedPassword = await bcrypt.hash(rawPassword, 10)

    // ── Employee ID generate karo ──
    const employeeId = await generateEmployeeId(collegeShortName)

    // ── User account banao ──
    const userAccount = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role:     'teacher',
      collegeId,
      isActive: true
    })

    // ── Teacher profile banao ──
    const teacher = await Teacher.create({
      userId:       userAccount._id,
      collegeId,
      subjects:     subjects ?? [],
      salaryType:   salaryType   ?? 'monthly',
      salaryAmount: salaryAmount ?? 0,
    })

    return res.status(201).json({
      success: true,
      msg:     `${name} ka account ban gaya!`,
      data: {
        employeeId,
        name,
        email,
        phone,
        password:    rawPassword, // Sirf pehli baar dikhao
        subjects,
        salaryType,
        salaryAmount
      }
    })

  } catch (error) {
    console.error('❌ addTeacher error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/admin/teachers
// @desc    College ke saare teachers
// @access  Principal only
// ─────────────────────────────────────────
export const getAllTeachers = async (req, res) => {
  try {
    const { collegeId } = req.user

    const teachers = await Teacher.find({ collegeId, isActive: true })
      .populate('userId',          'name email phone')
      .populate('assignedClassId', 'className section')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      total:   teachers.length,
      data:    teachers
    })

  } catch (error) {
    console.error('❌ getAllTeachers error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/admin/teachers/:teacherId/salary
// @desc    Teacher ki salary update karna
// @access  Principal only
// ─────────────────────────────────────────
export const updateSalary = async (req, res) => {
  try {
    const { teacherId }              = req.params
    const { salaryType, salaryAmount, reason } = req.body
    const { collegeId, userId }      = req.user

    const teacher = await Teacher.findOne({ _id: teacherId, collegeId })
    if (!teacher) {
      return res.status(404).json({ success: false, msg: 'Teacher nahi mila' })
    }

    // History mein purani salary save karo
    teacher.salaryHistory.push({
      changedBy: userId,
      oldAmount: teacher.salaryAmount,
      newAmount: salaryAmount,
      reason:    reason ?? null
    })

    teacher.salaryType   = salaryType   ?? teacher.salaryType
    teacher.salaryAmount = salaryAmount ?? teacher.salaryAmount
    await teacher.save()

    return res.status(200).json({
      success: true,
      msg:     'Salary update ho gayi!',
      data: {
        salaryType:   teacher.salaryType,
        salaryAmount: teacher.salaryAmount
      }
    })

  } catch (error) {
    console.error('❌ updateSalary error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/admin/teachers/:teacherId/subjects
// @desc    Teacher ke subjects update karna
// @access  Principal only
// ─────────────────────────────────────────
export const updateSubjects = async (req, res) => {
  try {
    const { teacherId } = req.params
    const { subjects }  = req.body
    const { collegeId } = req.user

    const teacher = await Teacher.findOne({ _id: teacherId, collegeId })
    if (!teacher) {
      return res.status(404).json({ success: false, msg: 'Teacher nahi mila' })
    }

    teacher.subjects = subjects
    await teacher.save()

    return res.status(200).json({
      success: true,
      msg:     'Subjects update ho gaye!',
      data:    { subjects: teacher.subjects }
    })

  } catch (error) {
    console.error('❌ updateSubjects error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/admin/teachers/:teacherId/deactivate
// @desc    Teacher ko deactivate karna (left)
// @access  Principal only
// ─────────────────────────────────────────
export const deactivateTeacher = async (req, res) => {
  try {
    const { teacherId }  = req.params
    const { leftReason } = req.body
    const { collegeId }  = req.user

    const teacher = await Teacher.findOne({ _id: teacherId, collegeId })
    if (!teacher) {
      return res.status(404).json({ success: false, msg: 'Teacher nahi mila' })
    }

    // Teacher profile deactivate karo
    teacher.isActive   = false
    teacher.leftAt     = new Date()
    teacher.leftReason = leftReason ?? null
    await teacher.save()

    // User account bhi deactivate karo
    await User.findByIdAndUpdate(teacher.userId, { isActive: false })

    return res.status(200).json({
      success: true,
      msg:     'Teacher deactivate ho gaya. Record history mein save hai.'
    })

  } catch (error) {
    console.error('❌ deactivateTeacher error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   POST /api/admin/teachers/:teacherId/substitute
// @desc    Ek din ke liye substitute access dena
// @access  Principal only
// ─────────────────────────────────────────
export const giveSubstituteAccess = async (req, res) => {
  try {
    const { teacherId }    = req.params
    const { classId, date } = req.body
    const { collegeId, userId } = req.user

    const teacher = await Teacher.findOne({ _id: teacherId, collegeId })
    if (!teacher) {
      return res.status(404).json({ success: false, msg: 'Teacher nahi mila' })
    }

    const classData = await Class.findOne({ _id: classId, collegeId })
    if (!classData) {
      return res.status(404).json({ success: false, msg: 'Class nahi mili' })
    }

    // Substitute access add karo
    teacher.substituteAccess.push({
      classId,
      date,
      givenBy: userId
    })
    await teacher.save()

    return res.status(200).json({
      success: true,
      msg:     `Teacher ko ${date} ke liye Class ${classData.className} ${classData.section} ka access de diya gaya!`
    })

  } catch (error) {
    console.error('❌ giveSubstituteAccess error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}