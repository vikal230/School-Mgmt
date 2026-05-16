import { Router } from 'express'
import {
  markAttendance,
  getAttendanceByDate,
  getMonthlyAttendance,
  editAttendanceByPrincipal,
  requestAttendanceEdit,
  approveAttendanceEdit,
  markTeacherAttendance,
  verifyTeacherAttendance,
  editTeacherAttendance,
} from '../controllers/attendance.controller.js'
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js'

const router = Router()
router.use(verifyJWT)

// ── Student Attendance ──
router.post  ('/mark',                          requireRole('principal', 'teacher'), markAttendance)
router.get   ('/:classId/:date',                requireRole('principal', 'teacher'), getAttendanceByDate)
router.get   ('/:classId/monthly/:year/:month', requireRole('principal', 'teacher'), getMonthlyAttendance)
router.patch ('/:attendanceId/edit',            requireRole('principal'),            editAttendanceByPrincipal)
router.post  ('/:attendanceId/edit-request',    requireRole('teacher'),              requestAttendanceEdit)
router.patch ('/:attendanceId/approve-edit',    requireRole('principal'),            approveAttendanceEdit)

// ── Teacher Attendance ──
router.post  ('/teacher/mark',              requireRole('teacher'),   markTeacherAttendance)
router.patch ('/teacher/:recordId/verify',  requireRole('principal'), verifyTeacherAttendance)
router.patch ('/teacher/:recordId/edit',    requireRole('principal'), editTeacherAttendance)

export default router;