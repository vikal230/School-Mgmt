import Attendance from '../models/Attendance.model.js'
import TeacherAttendance from '../models/TeacherAttendance.model.js'
import Student from '../models/Student.model.js'
import Teacher from '../models/Teacher.model.js'
import Class from '../models/Class.model.js'

// ─────────────────────────────────────────
// Helper: Aaj ki date string
// ─────────────────────────────────────────
const getTodayDate = () => new Date().toISOString().split('T')[0]

// ─────────────────────────────────────────
// Helper: Future date check
// ─────────────────────────────────────────
const isFutureDate = (date) => date > getTodayDate()

// ─────────────────────────────────────────
// @route   POST /api/attendance/mark
// @desc    Class ki attendance mark karo
// @access  Teacher + Principal
// ─────────────────────────────────────────
export const markAttendance = async (req, res) => {
  try {
    const { classId, date, students, academicYear } = req.body
    const { collegeId, userId, role }               = req.user

    // ── Future date check ──
    if (isFutureDate(date)) {
      return res.status(400).json({
        success: false,
        msg:     'Future ki attendance nahi lag sakti'
      })
    }

    // ── Class exist karti hai? ──
    const classData = await Class.findOne({ _id: classId, collegeId, status: 'active' })
    if (!classData) {
      return res.status(404).json({ success: false, msg: 'Class nahi mili' })
    }

    // ── Teacher ke paas is class ka access hai? ──
    if (role === 'teacher') {
      const teacher = await Teacher.findOne({ userId, collegeId })

      const isClassTeacher  = teacher?.assignedClassId?.toString() === classId
      const isSubstitute    = teacher?.substituteAccess?.some(
        s => s.classId.toString() === classId && s.date === date
      )

      if (!isClassTeacher && !isSubstitute) {
        return res.status(403).json({
          success: false,
          msg:     'Aapko is class ki attendance mark karne ka access nahi hai'
        })
      }
    }

    // ── Pehle se attendance hai? ──
    const existing = await Attendance.findOne({ collegeId, classId, date })
    if (existing) {
      return res.status(400).json({
        success: false,
        msg:     `${date} ki attendance pehle se mark ho chuki hai`
      })
    }

    // ── Attendance mark karo ──
    const isSubstitute = role === 'teacher'
      ? (await Teacher.findOne({ userId, collegeId }))
          ?.substituteAccess?.some(s => s.classId.toString() === classId && s.date === date)
      : false

    const attendance = await Attendance.create({
      collegeId,
      classId,
      date,
      academicYear,
      markedBy:     userId,
      isSubstitute: isSubstitute ?? false,
      students:     students.map(s => ({
        studentId: s.studentId,
        status:    s.status,
      }))
    })

    return res.status(201).json({
      success: true,
      msg:     `${date} ki attendance mark ho gayi!`,
      data:    attendance
    })

  } catch (error) {
    console.error('❌ markAttendance error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/attendance/:classId/:date
// @desc    Ek class ki ek din ki attendance
// @access  Teacher + Principal
// ─────────────────────────────────────────
export const getAttendanceByDate = async (req, res) => {
  try {
    const { classId, date } = req.params
    const { collegeId }     = req.user

    const attendance = await Attendance.findOne({ collegeId, classId, date })
      .populate('students.studentId', 'name studentUniqueId gender')
      .populate('markedBy',           'name role')

    if (!attendance) {
      return res.status(404).json({
        success: false,
        msg:     `${date} ki attendance nahi mili`
      })
    }

    return res.status(200).json({ success: true, data: attendance })

  } catch (error) {
    console.error('❌ getAttendanceByDate error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/attendance/:classId/monthly/:year/:month
// @desc    Ek class ki monthly attendance
// @access  Teacher + Principal
// ─────────────────────────────────────────
export const getMonthlyAttendance = async (req, res) => {
  try {
    const { classId, year, month } = req.params
    const { collegeId }            = req.user

    // Month ke saare records lo
    const startDate = `${year}-${month.padStart(2, '0')}-01`
    const endDate   = `${year}-${month.padStart(2, '0')}-31`

    const records = await Attendance.find({
      collegeId,
      classId,
      date: { $gte: startDate, $lte: endDate }
    })
    .populate('students.studentId', 'name studentUniqueId')
    .sort({ date: 1 })

    // Monthly summary calculate karo
    const studentSummary = {}

    for (const record of records) {
      for (const s of record.students) {
        const id   = s.studentId?._id?.toString()
        const name = s.studentId?.name

        if (!studentSummary[id]) {
          studentSummary[id] = {
            studentId:       id,
            name,
            totalDays:       0,
            presentDays:     0,
            absentDays:      0,
            lateDays:        0,
            percentage:      0,
          }
        }

        studentSummary[id].totalDays++
        if (s.status === 'present') studentSummary[id].presentDays++
        if (s.status === 'absent')  studentSummary[id].absentDays++
        if (s.status === 'late')    studentSummary[id].lateDays++
      }
    }

    // Percentage calculate karo
    Object.values(studentSummary).forEach(s => {
      s.percentage = s.totalDays > 0
        ? ((s.presentDays / s.totalDays) * 100).toFixed(1)
        : 0
    })

    return res.status(200).json({
      success: true,
      month:   `${year}-${month}`,
      data:    Object.values(studentSummary)
    })

  } catch (error) {
    console.error('❌ getMonthlyAttendance error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/attendance/:attendanceId/edit
// @desc    Principal directly attendance edit kare
// @access  Principal only
// ─────────────────────────────────────────
export const editAttendanceByPrincipal = async (req, res) => {
  try {
    const { attendanceId }          = req.params
    const { studentId, newStatus, reason } = req.body
    const { collegeId, userId }     = req.user

    const attendance = await Attendance.findOne({ _id: attendanceId, collegeId })
    if (!attendance) {
      return res.status(404).json({ success: false, msg: 'Attendance record nahi mila' })
    }

    // Student ka record dhundo
    const studentRecord = attendance.students.find(
      s => s.studentId.toString() === studentId
    )
    if (!studentRecord) {
      return res.status(404).json({ success: false, msg: 'Student ka record nahi mila' })
    }

    // Edit history mein save karo
    studentRecord.editHistory.push({
      editedBy:       userId,
      oldStatus:      studentRecord.status,
      newStatus,
      reason:         reason ?? null,
      approvalStatus: 'approved'
    })

    // Status update karo
    studentRecord.status = newStatus
    await attendance.save()

    return res.status(200).json({
      success: true,
      msg:     'Attendance update ho gayi!'
    })

  } catch (error) {
    console.error('❌ editAttendanceByPrincipal error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   POST /api/attendance/:attendanceId/edit-request
// @desc    Teacher attendance edit request bheje
// @access  Teacher only
// ─────────────────────────────────────────
export const requestAttendanceEdit = async (req, res) => {
  try {
    const { attendanceId }               = req.params
    const { studentId, newStatus, reason } = req.body
    const { collegeId, userId }          = req.user

    const attendance = await Attendance.findOne({ _id: attendanceId, collegeId })
    if (!attendance) {
      return res.status(404).json({ success: false, msg: 'Attendance record nahi mila' })
    }

    const studentRecord = attendance.students.find(
      s => s.studentId.toString() === studentId
    )
    if (!studentRecord) {
      return res.status(404).json({ success: false, msg: 'Student ka record nahi mila' })
    }

    // Pehle se pending request to nahi?
    if (studentRecord.pendingEdit?.status === 'pending') {
      return res.status(400).json({
        success: false,
        msg:     'Pehle se ek request pending hai'
      })
    }

    studentRecord.pendingEdit = {
      requestedBy: userId,
      requestedAt: new Date(),
      newStatus,
      reason:      reason ?? null,
      status:      'pending'
    }

    await attendance.save()

    return res.status(200).json({
      success: true,
      msg:     'Edit request Principal ke paas bhej di gayi!'
    })

  } catch (error) {
    console.error('❌ requestAttendanceEdit error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/attendance/:attendanceId/approve-edit
// @desc    Principal teacher ki edit request approve kare
// @access  Principal only
// ─────────────────────────────────────────
// export const approveAttendanceEdit = async (req, res) => {
//   try {
//     const { attendanceId } = req.params
//     const { studentId }    = req.body
//     const { collegeId, userId } = req.user

//     const attendance = await Attendance.findOne({ _id: attendanceId, collegeId })
//     if (!attendance) {
//       return res.status(404).json({ success: false, msg: 'Attendance record nahi mila' })
//     }

//     const studentRecord = attendance.students.find(
//       s => s.studentId.toString() === studentId
//     )

//     if (!studentRecord?.pendingEdit || studentRecord.pendingEdit.status !== 'pending') {
//       return res.status(400).json({ success: false, msg: 'Koi pending request nahi hai' })
//     }

//     const pending = studentRecord.pendingEdit

//     // History mein save karo
//     studentRecord.editHistory.push({
//       editedBy:       userId,
//       oldStatus:      studentRecord.status,
//       newStatus:      pending.newStatus,
//       reason:         pending.reason,
//       approvalStatus: 'approved'
//     })

//     // Apply karo
//     studentRecord.status         = pending.newStatus
//     pending.status               = 'approved'

//     student.markModified('students')
//     await attendance.save()

//     return res.status(200).json({
//       success: true,
//       msg:     'Attendance edit approve ho gayi!'
//     })

//   } catch (error) {
//     console.error('❌ approveAttendanceEdit error:', error.message)
//     return res.status(500).json({ success: false, msg: 'Server error' })
//   }
// }
export const approveAttendanceEdit = async (req, res) => {
  try {
    const { attendanceId }      = req.params
    const { studentId }         = req.body
    const { collegeId, userId } = req.user

    const attendance = await Attendance.findOne({ _id: attendanceId, collegeId })
    if (!attendance) {
      return res.status(404).json({ success: false, msg: 'Attendance record nahi mila' })
    }

    const studentRecord = attendance.students.find(
      s => s.studentId.toString() === studentId
    )

    if (!studentRecord?.pendingEdit || studentRecord.pendingEdit.status !== 'pending') {
      return res.status(400).json({ success: false, msg: 'Koi pending request nahi hai' })
    }

    const pending = studentRecord.pendingEdit

    if (!pending.newStatus) {
  pending.status = 'rejected'
  await attendance.save()
  return res.status(400).json({
    success: false,
    msg: 'Purani request invalid thi — teacher se dobara request karwao'
  })
}
    // History mein save karo
    studentRecord.editHistory.push({
      editedBy:       userId,
      oldStatus:      studentRecord.status,
      newStatus:      pending.newStatus,
      reason:         pending.reason,
      approvalStatus: 'approved'
    })

    // Apply karo
    studentRecord.status   = pending.newStatus
    pending.status         = 'approved'

    // ← Ye fix hai — student nahi attendance
    attendance.markModified('students')
    await attendance.save()

    return res.status(200).json({
      success: true,
      msg:     'Attendance edit approve ho gayi!'
    })

  } catch (error) {
    console.error('❌ approveAttendanceEdit error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   POST /api/attendance/teacher/mark
// @desc    Teacher apni attendance mark kare
// @access  Teacher only
// ─────────────────────────────────────────
export const markTeacherAttendance = async (req, res) => {
  try {
    const { date, status }      = req.body
    const { collegeId, userId } = req.user

    // Future date check
    if (isFutureDate(date)) {
      return res.status(400).json({
        success: false,
        msg:     'Future ki attendance nahi lag sakti'
      })
    }

    // Pehle se hai?
    const existing = await TeacherAttendance.findOne({
      collegeId,
      teacherId: userId,
      date
    })
    if (existing) {
      return res.status(400).json({
        success: false,
        msg:     `${date} ki attendance pehle se mark ho chuki hai`
      })
    }

    const attendance = await TeacherAttendance.create({
      collegeId,
      teacherId:          userId,
      date,
      status,
      markedBy:           userId,
      verificationStatus: 'pending', // Principal verify karega
    })

    return res.status(201).json({
      success: true,
      msg:     `Aapki ${date} ki attendance mark ho gayi! Principal verify karega.`,
      data:    attendance
    })

  } catch (error) {
    console.error('❌ markTeacherAttendance error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/attendance/teacher/:recordId/verify
// @desc    Principal teacher ki attendance verify kare
// @access  Principal only
// ─────────────────────────────────────────
export const verifyTeacherAttendance = async (req, res) => {
  try {
    const { recordId }          = req.params
    const { collegeId, userId } = req.user

    const record = await TeacherAttendance.findOne({ _id: recordId, collegeId })
    if (!record) {
      return res.status(404).json({ success: false, msg: 'Record nahi mila' })
    }

    record.verificationStatus = 'verified'
    record.verifiedBy         = userId
    record.verifiedAt         = new Date()
    await record.save()

    return res.status(200).json({
      success: true,
      msg:     'Teacher ki attendance verify ho gayi!'
    })

  } catch (error) {
    console.error('❌ verifyTeacherAttendance error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/attendance/teacher/:recordId/edit
// @desc    Principal teacher ki attendance edit kare
// @access  Principal only
// ─────────────────────────────────────────
export const editTeacherAttendance = async (req, res) => {
  try {
    const { recordId }               = req.params
    const { newStatus, reason }      = req.body
    const { collegeId, userId }      = req.user

    const record = await TeacherAttendance.findOne({ _id: recordId, collegeId })
    if (!record) {
      return res.status(404).json({ success: false, msg: 'Record nahi mila' })
    }

    record.editHistory.push({
      editedBy:  userId,
      oldStatus: record.status,
      newStatus,
      reason:    reason ?? null
    })

    record.status = newStatus
    await record.save()

    return res.status(200).json({
      success: true,
      msg:     'Teacher ki attendance update ho gayi!'
    })

  } catch (error) {
    console.error('❌ editTeacherAttendance error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}
