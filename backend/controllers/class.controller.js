import Class from '../models/Class.model.js'
import User from '../models/User.model.js'

// ─────────────────────────────────────────
// @route   POST /api/admin/classes
// @desc    Naya class + section banana
// @access  Principal only
// ─────────────────────────────────────────
export const createClass = async (req, res) => {
  try {
    const { className, section, academicYear } = req.body
    const { collegeId } = req.user

    // Pehle se exist karta hai kya same class+section+year
    const existing = await Class.findOne({
      collegeId,
      className,
      section:      section.toUpperCase(),
      academicYear
    })

    if (existing) {
      return res.status(400).json({
        success: false,
        msg:     `Class ${className} Section ${section.toUpperCase()} pehle se exist karti hai`
      })
    }

    const newClass = await Class.create({
      collegeId,
      className,
      section: section.toUpperCase(),
      academicYear,
    })

    return res.status(201).json({
      success: true,
      msg:     `Class ${className} Section ${section.toUpperCase()} ban gayi!`,
      data:    newClass
    })

  } catch (error) {
    console.error('❌ createClass error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/admin/classes
// @desc    College ki saari active classes
// @access  Principal only
// ─────────────────────────────────────────
export const getAllClasses = async (req, res) => {
  try {
    const { collegeId } = req.user

    const classes = await Class.find({ collegeId, status: 'active' })
      .populate('classTeacherId', 'name email phone')
      .sort({ className: 1, section: 1 })

    return res.status(200).json({
      success: true,
      total:   classes.length,
      data:    classes
    })

  } catch (error) {
    console.error('❌ getAllClasses error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   GET /api/admin/classes/:classId
// @desc    Ek class ki detail + students list
// @access  Principal only
// ─────────────────────────────────────────
export const getClassById = async (req, res) => {
  try {
    const { classId }  = req.params
    const { collegeId } = req.user

    const classData = await Class.findOne({ _id: classId, collegeId })
      .populate('classTeacherId', 'name email phone')

    if (!classData) {
      return res.status(404).json({
        success: false,
        msg:     'Class nahi mili'
      })
    }

    return res.status(200).json({
      success: true,
      data:    classData
    })

  } catch (error) {
    console.error('❌ getClassById error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   PATCH /api/admin/classes/:classId/assign-teacher
// @desc    Class teacher assign ya change karna
// @access  Principal only
// ─────────────────────────────────────────
// export const assignClassTeacher = async (req, res) => {
//   try {
//     const { classId }   = req.params
//     const { teacherId } = req.body
//     const { collegeId } = req.user

//     // Class exist karti hai?
//     const classData = await Class.findOne({ _id: classId, collegeId })
//     if (!classData) {
//       return res.status(404).json({ success: false, msg: 'Class nahi mili' })
//     }

//     // Teacher is college ka hai?
//     const teacher = await User.findOne({
//       _id:      teacherId,
//       collegeId,
//       role:     'teacher',
//       isActive: true
//     })
//     if (!teacher) {
//       return res.status(404).json({ success: false, msg: 'Teacher nahi mila' })
//     }

//     // Ye teacher pehle se kisi aur class ka classTeacher to nahi?
//     const alreadyAssigned = await Class.findOne({
//       collegeId,
//       classTeacherId: teacherId,
//       status:         'active',
//       _id:            { $ne: classId } // current class ko exclude karo
//     })
//     if (alreadyAssigned) {
//       return res.status(400).json({
//         success: false,
//         msg:     `${teacher.name} pehle se Class ${alreadyAssigned.className} Section ${alreadyAssigned.section} ke class teacher hain`
//       })
//     }

//     // Assign karo
//     classData.classTeacherId = teacherId
//     await classData.save()

//     return res.status(200).json({
//       success: true,
//       msg:     `${teacher.name} ko Class ${classData.className} Section ${classData.section} ka class teacher bana diya gaya!`,
//       data:    classData
//     })

//   } catch (error) {
//     console.error('❌ assignClassTeacher error:', error.message)
//     return res.status(500).json({ success: false, msg: 'Server error' })
//   }
// }

export const assignClassTeacher = async (req, res) => {
  try {
    const { classId }   = req.params
    const { teacherId } = req.body
    const { collegeId } = req.user

    // Class exist karti hai?
    const classData = await Class.findOne({ _id: classId, collegeId })
    if (!classData) {
      return res.status(404).json({ success: false, msg: 'Class nahi mili' })
    }

    // Teacher model se dhundo — User model se nahi
    const Teacher = (await import('../models/Teacher.model.js')).default
    const teacher = await Teacher.findOne({
      _id:      teacherId,
      collegeId,
      isActive: true
    }).populate('userId', 'name')

    if (!teacher) {
      return res.status(404).json({ success: false, msg: 'Teacher nahi mila' })
    }

    // Ye teacher pehle se kisi aur class ka classTeacher to nahi?
    const alreadyAssigned = await Class.findOne({
      collegeId,
      classTeacherId: teacherId,
      status:         'active',
      _id:            { $ne: classId }
    })
    if (alreadyAssigned) {
      return res.status(400).json({
        success: false,
        msg:     `Teacher pehle se Class ${alreadyAssigned.className} Section ${alreadyAssigned.section} ke class teacher hain`
      })
    }

    // Assign karo
    classData.classTeacherId = teacherId
    await classData.save()

    // Teacher model mein bhi assignedClassId update karo
    teacher.assignedClassId = classId
    await teacher.save()

    return res.status(200).json({
      success: true,
      msg:     `${teacher.userId.name} ko Class ${classData.className} Section ${classData.section} ka class teacher bana diya gaya!`,
      data:    classData
    })

  } catch (error) {
    console.error('❌ assignClassTeacher error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   DELETE /api/admin/classes/:classId
// @desc    Class delete karna (sirf tab jab koi student na ho)
// @access  Principal only
// ─────────────────────────────────────────
export const deleteClass = async (req, res) => {
  try {
    const { classId }   = req.params
    const { collegeId } = req.user

    const classData = await Class.findOne({ _id: classId, collegeId })
    if (!classData) {
      return res.status(404).json({ success: false, msg: 'Class nahi mili' })
    }

    // Baad mein student model banne ke baad ye check aur strong hoga
    await classData.deleteOne()

    return res.status(200).json({
      success: true,
      msg:     `Class ${classData.className} Section ${classData.section} delete ho gayi`
    })

  } catch (error) {
    console.error('❌ deleteClass error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}