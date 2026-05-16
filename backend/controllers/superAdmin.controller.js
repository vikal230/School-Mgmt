import User from '../models/User.model.js'
import College from '../models/College.model.js'

// Saari colleges list (filter by status)
export const getAllColleges = async (req, res) => {
  try {
    const { status } = req.query
    const filter = status ? { status } : {}

    const colleges = await College.find(filter)
      .populate('principalId', 'name email phone')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      total:   colleges.length,
      data:    colleges
    })
  } catch (error) {
    console.error('❌ getAllColleges error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// College approve karo
export const approveCollege = async (req, res) => {
  try {
    const { collegeId } = req.params

    const college = await College.findById(collegeId)
    if (!college)
      return res.status(404).json({ success: false, msg: 'College nahi mili' })

    if (college.status === 'approved')
      return res.status(400).json({ success: false, msg: 'College pehle se approved hai' })

    college.status = 'approved'
    await college.save()

    await User.findByIdAndUpdate(college.principalId, { isActive: true })

    return res.status(200).json({
      success: true,
      msg:  `✅ ${college.name} approved! Principal ab login kar sakta hai.`,
      data: { collegeId: college._id, status: college.status }
    })
  } catch (error) {
    console.error('❌ approveCollege error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// College reject karo
export const rejectCollege = async (req, res) => {
  try {
    const { collegeId } = req.params
    const { reason } = req.body

    const college = await College.findById(collegeId)
    if (!college)
      return res.status(404).json({ success: false, msg: 'College nahi mili' })

    college.status          = 'rejected'
    college.rejectionReason = reason ?? 'Koi reason nahi diya'
    await college.save()

    return res.status(200).json({
      success: true,
      msg:  `❌ ${college.name} reject kar di gayi.`,
      data: { collegeId: college._id, status: college.status }
    })
  } catch (error) {
    console.error('❌ rejectCollege error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// College block karo
export const blockCollege = async (req, res) => {
  try {
    const { collegeId } = req.params

    const college = await College.findById(collegeId)
    if (!college)
      return res.status(404).json({ success: false, msg: 'College nahi mili' })

    college.status = 'blocked'
    await college.save()

    await User.findByIdAndUpdate(college.principalId, { isActive: false })

    return res.status(200).json({
      success: true,
      msg:  `🚫 ${college.name} block kar di gayi.`,
      data: { collegeId: college._id, status: college.status }
    })
  } catch (error) {
    console.error('❌ blockCollege error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}