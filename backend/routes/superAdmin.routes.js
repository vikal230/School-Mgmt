import { Router } from 'express'
import {
  getAllColleges,
  approveCollege,
  rejectCollege,
  blockCollege,
} from '../controllers/superAdmin.controller.js'
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js'

const router = Router()

router.use(verifyJWT)
router.use(requireRole('superAdmin'))

router.get   ('/colleges',                      getAllColleges)
router.patch ('/colleges/:collegeId/approve',   approveCollege)
router.patch ('/colleges/:collegeId/reject',    rejectCollege)
router.patch ('/colleges/:collegeId/block',     blockCollege)

export default router