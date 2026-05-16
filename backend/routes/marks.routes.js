import { Router } from 'express'
import {
  setExamSettings,
  enterMarks,
  lockResult,
  editMarksByPrincipal,
  requestMarksEdit,
  approveMarksEdit,
  getStudentResult,
  getClassResult,
} from '../controllers/marks.controller.js'
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js'

const router = Router()
router.use(verifyJWT)

// Settings
router.post  ('/settings',                  requireRole('principal'),            setExamSettings)

// Marks CRUD
router.post  ('/enter',                     requireRole('principal', 'teacher'), enterMarks)
router.patch ('/:marksId/lock',             requireRole('principal', 'teacher'), lockResult)
router.patch ('/:marksId/edit',             requireRole('principal'),            editMarksByPrincipal)
router.post  ('/:marksId/edit-request',     requireRole('teacher'),              requestMarksEdit)
router.patch ('/:marksId/approve-edit',     requireRole('principal'),            approveMarksEdit)

// Results
router.get   ('/student/:studentId',        requireRole('principal', 'teacher', 'student'), getStudentResult)
router.get   ('/class/:classId',            requireRole('principal', 'teacher'), getClassResult)

export default router