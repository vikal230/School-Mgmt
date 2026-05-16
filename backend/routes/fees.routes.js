import { Router } from 'express'
import {
  setFeeStructure,
  updateFeeStructure,
  getFeeStructure,
  assignFeesToStudent,
  recordPayment,
  getStudentFees,
  getDueStudents,
} from '../controllers/fees.controller.js'
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js'

const router = Router()
router.use(verifyJWT)

// Fee Structure
router.post  ('/structure',              requireRole('principal'),            setFeeStructure)
router.patch ('/structure/:className',   requireRole('principal'),            updateFeeStructure)
router.get   ('/structure',              requireRole('principal'),            getFeeStructure)

// Student Fees
router.post  ('/assign/:studentId',      requireRole('principal'),            assignFeesToStudent)
router.post  ('/pay/:studentId',         requireRole('principal'),            recordPayment)
router.get   ('/student/:studentId',     requireRole('principal', 'teacher', 'student'), getStudentFees)
router.get   ('/due',                    requireRole('principal', 'teacher'), getDueStudents)

export default router