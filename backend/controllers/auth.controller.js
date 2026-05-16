import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import User from '../models/User.model.js'
import College from '../models/College.model.js'

// ─────────────────────────────────────────
// Helper: JWT token banana
// ─────────────────────────────────────────
const generateToken = (user) => {
  return jwt.sign(
    {
      userId:    user._id,
      role:      user.role,
      collegeId: user.collegeId ?? null,
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}

// ─────────────────────────────────────────
// @route   POST /api/auth/register-college
// @desc    Principal apne college ki registration request bhejta hai
// @access  Public
// ─────────────────────────────────────────
export const registerCollege = async (req, res) => {
  try {
    const {
      collegeName,
      collegeEmail,
      collegePhone,
      collegeCity,
      collegeAddress,
      principalName,
      principalEmail,
      principalPhone,
      password,
    } = req.body

    // ── Check 1: College email pehle se registered to nahi? ──
    const collegeExists = await College.findOne({ email: collegeEmail })
    if (collegeExists) {
      return res.status(400).json({
        success: false,
        msg: 'Is email se college pehle se registered hai'
      })
    }

    // ── Check 2: Principal email pehle se exist to nahi karta? ──
    const principalExists = await User.findOne({ email: principalEmail })
    if (principalExists) {
      return res.status(400).json({
        success: false,
        msg: 'Is email se account pehle se exist karta hai'
      })
    }

    // ── College banao (status: pending — SuperAdmin approve karega) ──
    const college = await College.create({
      name:    collegeName,
      email:   collegeEmail,
      phone:   collegePhone,
      city:    collegeCity,
      address: collegeAddress,
      status:  'pending',
    })

    // ── Principal ka password hash karo ──
    const hashedPassword = await bcrypt.hash(password, 10)

    // ── Principal account banao ──
    const principal = await User.create({
      name:      principalName,
      email:     principalEmail,
      phone:     principalPhone,
      password:  hashedPassword,
      role:      'principal',
      collegeId: college._id,
      isActive:  false, // SuperAdmin approve karne ke baad true hoga
    })

    // ── College mein principalId save karo ──
    college.principalId = principal._id
    await college.save()

    return res.status(201).json({
      success: true,
      msg: 'Registration request submit ho gayi! SuperAdmin ke approve karne ka wait karo.',
      data: {
        collegeName: college.name,
        status:      college.status,
      }
    })

  } catch (error) {
    console.error('❌ registerCollege error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}

// ─────────────────────────────────────────
// @route   POST /api/auth/login
// @desc    Koi bhi role login kar sakta hai
// @access  Public
// ─────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email, password } = req.body

    // ── User dhundo ──
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(404).json({
        success: false,
        msg: 'Email ya password galat hai'
      })
    }

    // ── Account active hai? (SuperAdmin ne approve kiya?) ──
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        msg: 'Aapka account abhi approved nahi hua. SuperAdmin se contact karo.'
      })
    }

    // ── Password check karo ──
    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        msg: 'Email ya password galat hai'
      })
    }

    // ── Token banao ──
    const token = generateToken(user)

    return res.status(200).json({
      success: true,
      msg:     'Login successful!',
      token,
      user: {
        id:        user._id,
        name:      user.name,
        email:     user.email,
        role:      user.role,
        collegeId: user.collegeId,
      }
    })

  } catch (error) {
    console.error('❌ login error:', error.message)
    return res.status(500).json({ success: false, msg: 'Server error' })
  }
}