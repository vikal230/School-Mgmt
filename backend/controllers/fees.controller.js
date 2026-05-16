import FeeStructure from '../models/FeeStructure.model.js'
import StudentFee from '../models/StudentFee.model.js'
import Student from '../models/Student.model.js'
import Class from '../models/Class.model.js'

// ─────────────────────────────────────────
// Helper: Receipt number generate karo
// Format: RCP-2026-0001
// ─────────────────────────────────────────
const generateReceiptNumber = async (collegeId) => {
  const count  = await StudentFee.aggregate([
    { $match: { collegeId } },
    { $unwind: '$payments' },
    { $count: 'total' }
  ])
  const number = String((count[0]?.total ?? 0) + 1).padStart(4, '0')
  return `RCP-${new Date().getFullYear()}-${number}`
}

// ─────────────────────────────────────────
// @route   POST /api/fees/structure
// @desc    Class ki fee structure set karo
// @access  Principal only
// ─────────────────────────────────────────
export const setFeeStructure = async (req, res) => {
  try {
    const { className, academicYear, feeType, amount } = req.body
    const { collegeId, userId } = req.user

    // Pehle se exist karta hai?
    const existing = await FeeStructure.findOne({ collegeId, className, academicYear })

    if (existing) {
      return res.status(400).json({
        success: false,
        msg:     `Class ${className} ki ${academicYear} fees pehle se set hai — edit API use karo`
      })
    }

    const feeStructure = await FeeStructure.create({
      collegeId,
      className,
      academicYear,
      feeType,
      amount,
    })

    return res.status(201).json({
      success: true,
      msg:     `Class ${className} ki fees set ho gayi!`,
      data:    feeStructure
    })

  } catch (error) {
    console.error('❌ setFeeStructure error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/fees/structure/:className
// @desc    Class ki fees update karo + sabhi students update
// @access  Principal only
// ─────────────────────────────────────────
export const updateFeeStructure = async (req, res) => {
  try {
    const { className }              = req.params
    const { amount, academicYear, reason } = req.body
    const { collegeId, userId }      = req.user

    const feeStructure = await FeeStructure.findOne({
      collegeId,
      className: Number(className),
      academicYear
    })

    if (!feeStructure) {
      return res.status(404).json({ success: false, msg: 'Fee structure nahi mila' })
    }

    const oldAmount = feeStructure.amount

    // History mein save karo
    feeStructure.amountHistory.push({
      changedBy: userId,
      oldAmount,
      newAmount: amount,
      reason:    reason ?? null
    })

    feeStructure.amount = amount
    await feeStructure.save()

    // Sabhi active students ki fees update karo
    const studentFees = await StudentFee.find({
      collegeId,
      academicYear,
    }).populate('classId', 'className')

    // Sirf us class ke students update karo
    for (const sf of studentFees) {
      if (sf.classId?.className === Number(className)) {
        const alreadyPaid = sf.paidAmount
        sf.totalAmount    = amount
        sf.dueAmount      = Math.max(0, amount - alreadyPaid)

        // Status update karo
        if (sf.dueAmount === 0)        sf.status = 'paid'
        else if (sf.paidAmount > 0)    sf.status = 'partial'
        else                           sf.status = 'due'

        await sf.save()
      }
    }

    return res.status(200).json({
      success: true,
      msg:     `Class ${className} ki fees ${oldAmount} se ${amount} ho gayi! Sabhi students update ho gaye.`,
      data:    feeStructure
    })

  } catch (error) {
    console.error('❌ updateFeeStructure error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/fees/structure
// @desc    Saari classes ki fee structure dekho
// @access  Principal only
// ─────────────────────────────────────────
export const getFeeStructure = async (req, res) => {
  try {
    const { collegeId }   = req.user
    const { academicYear } = req.query

    const filter = { collegeId }
    if (academicYear) filter.academicYear = academicYear

    const structures = await FeeStructure.find(filter)
      .sort({ className: 1 })

    return res.status(200).json({
      success: true,
      total:   structures.length,
      data:    structures
    })

  } catch (error) {
    console.error('❌ getFeeStructure error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   POST /api/fees/assign/:studentId
// @desc    Student ko fees assign karo (admission ke time)
// @access  Principal only
// ─────────────────────────────────────────
export const assignFeesToStudent = async (req, res) => {
  try {
    const { studentId }   = req.params
    const { collegeId }   = req.user

    const student = await Student.findOne({ _id: studentId, collegeId })
    if (!student) {
      return res.status(404).json({ success: false, msg: 'Student nahi mila' })
    }

    const classData = await Class.findById(student.classId)
    if (!classData) {
      return res.status(404).json({ success: false, msg: 'Class nahi mili' })
    }

    // Is class ki fee structure dekho
    const feeStructure = await FeeStructure.findOne({
      collegeId,
      className:    classData.className,
      academicYear: student.academicYear
    })

    if (!feeStructure) {
      return res.status(404).json({
        success: false,
        msg:     `Class ${classData.className} ki fee structure set nahi hai — pehle set karo`
      })
    }

    // Pehle se assign hai?
    const existing = await StudentFee.findOne({
      studentId,
      collegeId,
      academicYear: student.academicYear
    })

    if (existing) {
      return res.status(400).json({
        success: false,
        msg:     'Student ko fees pehle se assign hai'
      })
    }

    const studentFee = await StudentFee.create({
      studentId,
      collegeId,
      classId:      student.classId,
      academicYear: student.academicYear,
      totalAmount:  feeStructure.amount,
      paidAmount:   0,
      dueAmount:    feeStructure.amount,
      feeType:      feeStructure.feeType,
      status:       'due'
    })

    return res.status(201).json({
      success: true,
      msg:     'Student ko fees assign ho gayi!',
      data:    studentFee
    })

  } catch (error) {
    console.error('❌ assignFeesToStudent error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   POST /api/fees/pay/:studentId
// @desc    Student ki payment record karo (cash)
// @access  Principal only
// ─────────────────────────────────────────
export const recordPayment = async (req, res) => {
  try {
    const { studentId }              = req.params
    const { amount, forMonth }       = req.body
    const { collegeId, userId }      = req.user

    const studentFee = await StudentFee.findOne({
      studentId,
      collegeId,
    }).sort({ createdAt: -1 })

    if (!studentFee) {
      return res.status(404).json({ success: false, msg: 'Student ka fee record nahi mila' })
    }

    if (studentFee.dueAmount === 0) {
      return res.status(400).json({ success: false, msg: 'Fees puri pay ho chuki hai' })
    }

    if (amount > studentFee.dueAmount) {
      return res.status(400).json({
        success: false,
        msg:     `Amount zyada hai — sirf ${studentFee.dueAmount} baaki hai`
      })
    }

    // Receipt number generate karo
    const receiptNumber = await generateReceiptNumber(collegeId)

    // Payment add karo
    studentFee.payments.push({
      amount,
      paymentMode:   'cash',
      receiptNumber,
      forMonth:      forMonth ?? null,
      recordedBy:    userId
    })

    // Amounts update karo
    studentFee.paidAmount += amount
    studentFee.dueAmount  -= amount

    // Status update karo
    if (studentFee.dueAmount === 0)     studentFee.status = 'paid'
    else if (studentFee.paidAmount > 0) studentFee.status = 'partial'

    await studentFee.save()

    return res.status(200).json({
      success: true,
      msg:     'Payment record ho gayi!',
      data: {
        receiptNumber,
        paidAmount:  studentFee.paidAmount,
        dueAmount:   studentFee.dueAmount,
        status:      studentFee.status
      }
    })

  } catch (error) {
    console.error('❌ recordPayment error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/fees/student/:studentId
// @desc    Student ki fees detail dekho
// @access  Principal + Teacher + Student
// ─────────────────────────────────────────
export const getStudentFees = async (req, res) => {
  try {
    const { studentId } = req.params
    const { collegeId } = req.user

    const studentFee = await StudentFee.findOne({ studentId, collegeId })
      .populate('studentId', 'name studentUniqueId')
      .populate('classId',   'className section')
      .sort({ createdAt: -1 })

    if (!studentFee) {
      return res.status(404).json({ success: false, msg: 'Fee record nahi mila' })
    }

    return res.status(200).json({ success: true, data: studentFee })

  } catch (error) {
    console.error('❌ getStudentFees error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/fees/due
// @desc    Saare due students ki list
// @access  Principal + Teacher
// ─────────────────────────────────────────
export const getDueStudents = async (req, res) => {
  try {
    const { collegeId } = req.user
    const { classId }   = req.query

    const filter = {
      collegeId,
      status: { $in: ['due', 'partial'] }
    }
    if (classId) filter.classId = classId

    const dueFees = await StudentFee.find(filter)
      .populate('studentId', 'name studentUniqueId phone parentPhone')
      .populate('classId',   'className section')
      .sort({ dueAmount: -1 })

    return res.status(200).json({
      success: true,
      total:   dueFees.length,
      data:    dueFees
    })

  } catch (error) {
    console.error('❌ getDueStudents error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}