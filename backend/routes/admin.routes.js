import { Router } from 'express'
import {
  createClass,
  getAllClasses,
  getClassById,
  assignClassTeacher,
  deleteClass,
} from '../controllers/class.controller.js'
import {
  addTeacher,
  getAllTeachers,
  updateSalary,
  updateSubjects,
  deactivateTeacher,
  giveSubstituteAccess,
} from '../controllers/teacher.controller.js'
import {
  addStudent,
  getStudentsByClass,
  getStudentDetail,
  updateSubjectsByPrincipal,
  requestSubjectChange,
  approveSubjectChange,
  removeStudent,
  getRemovedStudents,
} from '../controllers/student.controller.js'
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js'

import {
  promoteClass,
  getAllArchives,
  getAllAlumni,
  getPendingSubjectStudents,
} from '../controllers/promotion.controller.js'

const router = Router()

router.use(verifyJWT)

// ── Class Routes (Principal only) ──
router.post  ('/classes',                                         requireRole('principal'), createClass)
router.get   ('/classes',                                         requireRole('principal'), getAllClasses)
router.get   ('/classes/:classId',                                requireRole('principal'), getClassById)
router.patch ('/classes/:classId/assign-teacher',                 requireRole('principal'), assignClassTeacher)
router.delete('/classes/:classId',                                requireRole('principal'), deleteClass)

// ── Teacher Routes (Principal only) ──
router.post  ('/teachers',                                        requireRole('principal'), addTeacher)
router.get   ('/teachers',                                        requireRole('principal'), getAllTeachers)
router.patch ('/teachers/:teacherId/salary',                      requireRole('principal'), updateSalary)
router.patch ('/teachers/:teacherId/subjects',                    requireRole('principal'), updateSubjects)
router.patch ('/teachers/:teacherId/deactivate',                  requireRole('principal'), deactivateTeacher)
router.post  ('/teachers/:teacherId/substitute',                  requireRole('principal'), giveSubstituteAccess)

// ── Student Routes ──
router.post  ('/students',                                        requireRole('principal', 'teacher'), addStudent)
router.get   ('/students/:classId',                               requireRole('principal', 'teacher'), getStudentsByClass)
router.get   ('/students/detail/:studentId',                      requireRole('principal', 'teacher'), getStudentDetail)
router.patch ('/students/:studentId/subjects',                    requireRole('principal'),             updateSubjectsByPrincipal)
router.post  ('/students/:studentId/request-subject-change',      requireRole('teacher'),               requestSubjectChange)
router.patch ('/students/:studentId/approve-subject-change',      requireRole('principal'),             approveSubjectChange)
router.patch ('/students/:studentId/remove',                      requireRole('principal'),             removeStudent)
router.get('/archives/:academicYear/:className/:section', requireRole('principal'), getRemovedStudents)

// Promotion Routes
router.post('/promote',                    requireRole('principal'),            promoteClass)
router.get ('/archives',                   requireRole('principal'),            getAllArchives)
router.get ('/alumni',                     requireRole('principal'),            getAllAlumni)
router.get ('/pending-subjects',           requireRole('principal', 'teacher'), getPendingSubjectStudents)


export default router