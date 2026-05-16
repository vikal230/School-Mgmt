import { Router } from 'express'
import {
  addHomework,
  getHomeworkByClass,
  deleteHomework,
} from '../controllers/homework.controller.js'
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js'

const router = Router()
router.use(verifyJWT)

router.post  ('/',            requireRole('teacher'),                      addHomework)
router.get   ('/:classId',   requireRole('teacher', 'principal', 'student'), getHomeworkByClass)
router.delete('/:homeworkId', requireRole('teacher', 'principal'),         deleteHomework)

export default router