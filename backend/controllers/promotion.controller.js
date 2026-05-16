import Student from '../models/Student.model.js'
import Class from '../models/Class.model.js'
import ClassArchive from '../models/ClassArchive.model.js'

// ─────────────────────────────────────────
// @route   POST /api/admin/promote
// @desc    Ek class ke saare sections promote karo
// @access  Principal only
// ─────────────────────────────────────────
export const promoteClass = async (req, res) => {
  try {
    const { className, academicYear, newAcademicYear } = req.body
    const { collegeId, userId } = req.user

    // ── Step 1: Us class ke saare active sections lo ──
    const sections = await Class.find({
      collegeId,
      className,
      status: 'active'
    })

    if (!sections.length) {
      return res.status(404).json({
        success: false,
        msg:     `Class ${className} ka koi active section nahi mila`
      })
    }

    const promotionResults = []

    for (const section of sections) {

      // ── Step 2: Us section ke saare active students lo ──
      const students = await Student.find({
        classId:   section._id,
        collegeId,
        status:    'active'
      })

      // ── Step 3: Archive banao — purana data save karo ──
      let archive = await ClassArchive.findOne({
        collegeId,
        className,
        section:      section.section,
        academicYear,
      })

      if (!archive) {
        archive = await ClassArchive.create({
          collegeId,
          className,
          section:        section.section,
          academicYear,
          classTeacherId: section.classTeacherId,
          promotedBy:     userId,
          promotedAt:     new Date(),
          students: students.map(s => ({
            studentId:       s._id,
            studentUniqueId: s.studentUniqueId,
            name:            s.name,
            gender:          s.gender,
            board:           s.board,
            subjects:        s.subjects,
            stream:          s.stream,
            status:          s.status,
          }))
        })
      }

      // ── Step 4: Class 12 → Alumni ──
      if (className === 12) {
        await Student.updateMany(
          { classId: section._id, collegeId, status: 'active' },
          { status: 'alumni', leftAt: new Date() }
        )

        // Section archive mein mark karo
        section.status = 'archived'
        await section.save()

        promotionResults.push({
          section:  section.section,
          promoted: students.length,
          msg:      `Class 12 ${section.section} ke ${students.length} students alumni ban gaye`
        })

        continue
      }

      // ── Step 5: Agli class ka section dhundo ──
      const nextClassName = className + 1

      let nextSection = await Class.findOne({
        collegeId,
        className: nextClassName,
        section:   section.section,
        status:    'active'
      })

      // Agar agli class ka section exist nahi karta to banao
      if (!nextSection) {
        nextSection = await Class.create({
          collegeId,
          className:    nextClassName,
          section:      section.section,
          academicYear: newAcademicYear,
        })
      }

      // ── Step 6: Students ko agli class mein move karo ──
      for (const student of students) {

        // 8 → 9: Subjects clear karo — baad mein assign honge
        if (className === 8) {
          student.subjects = []
          student.hasUrdu  = false
        }

        // 10 → 11: Stream clear karo — baad mein assign hogi
        if (className === 10) {
          student.subjects = []
          student.stream   = null
        }

        // Agli class assign karo
        student.classId      = nextSection._id
        student.academicYear = newAcademicYear

        await student.save()
      }

      // ── Step 7: Purani class archive mark karo ──
      section.status = 'archived'
      await section.save()

      promotionResults.push({
        section:       section.section,
        promoted:      students.length,
        nextClassName,
        nextSection:   nextSection.section,
        msg:           `Class ${className}${section.section} ke ${students.length} students Class ${nextClassName}${nextSection.section} mein gaye`
      })
    }

    return res.status(200).json({
      success: true,
      msg:     `Class ${className} ki promotion complete!`,
      data:    promotionResults
    })

  } catch (error) {
    console.error('❌ promoteClass error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/admin/archives
// @desc    Saare archives dekho — year + class wise
// @access  Principal only
// ─────────────────────────────────────────
export const getAllArchives = async (req, res) => {
  try {
    const { collegeId } = req.user
    const { academicYear, className } = req.query

    const filter = { collegeId }
    if (academicYear) filter.academicYear = academicYear
    if (className)    filter.className    = Number(className)

    const archives = await ClassArchive.find(filter)
      .sort({ academicYear: -1, className: 1, section: 1 })

    return res.status(200).json({
      success: true,
      total:   archives.length,
      data:    archives
    })

  } catch (error) {
    console.error('❌ getAllArchives error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/admin/alumni
// @desc    Saare alumni students dekho
// @access  Principal only
// ─────────────────────────────────────────
export const getAllAlumni = async (req, res) => {
  try {
    const { collegeId } = req.user

    const alumni = await Student.find({ collegeId, status: 'alumni' })
      .select('-password')
      .sort({ updatedAt: -1 })

    return res.status(200).json({
      success: true,
      total:   alumni.length,
      data:    alumni
    })

  } catch (error) {
    console.error('❌ getAllAlumni error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/admin/pending-subjects
// @desc    Jin students ke subjects assign nahi hue
//          (8→9 ya 10→11 ke baad)
// @access  Principal + Teacher
// ─────────────────────────────────────────
export const getPendingSubjectStudents = async (req, res) => {
  try {
    const { collegeId } = req.user

    // Class 9 ya 11 ke students jinke subjects empty hain
    const classes = await Class.find({
      collegeId,
      className: { $in: [9, 11] },
      status:    'active'
    })

    const classIds = classes.map(c => c._id)

    const students = await Student.find({
      collegeId,
      classId:   { $in: classIds },
      status:    'active',
      subjects:  { $size: 0 }  // subjects empty hain
    })
    .select('-password')
    .populate('classId', 'className section')

    return res.status(200).json({
      success: true,
      total:   students.length,
      msg:     'Ye students hain jinke subjects/stream assign karne hain',
      data:    students
    })

  } catch (error) {
    console.error('❌ getPendingSubjectStudents error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}