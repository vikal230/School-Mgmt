import { Router } from 'express'
import {
  createNotice,
  getNotices,
  deactivateNotice,
} from '../controllers/notice.controller.js'
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js'

const router = Router()
router.use(verifyJWT)

router.post  ('/',            requireRole('principal', 'teacher'), createNotice)
router.get   ('/',            verifyJWT,                           getNotices)
router.patch ('/:noticeId',   requireRole('principal', 'teacher'), deactivateNotice)

export default router