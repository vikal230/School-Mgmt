import { Router } from 'express'
import { registerCollege, login } from '../controllers/auth.controller.js'
import { loginRateLimiter } from '../middleware/security.middleware.js'

const router = Router()

// College registration request (Principal bhejta hai)
router.post('/register-college', registerCollege)
router.post('/login', loginRateLimiter, login)  // ← strict limit

// Login (sabke liye — role JWT mein aayega)
// router.post('/login', login)

export default router