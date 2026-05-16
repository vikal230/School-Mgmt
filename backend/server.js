import express from 'express'
import mongoose from 'mongoose'
import cors from 'cors'
import dotenv from 'dotenv'
import connectDB from './config/db.js'
import authRoutes from './routes/auth.routes.js'
import superAdminRoutes from './routes/superAdmin.routes.js'
import adminClassRoutes from './routes/admin.routes.js'
import adminRoutes from './routes/admin.routes.js'
import attendanceRoutes from './routes/attendance.routes.js'
import feesRoutes from './routes/fees.routes.js'
import marksRoutes from './routes/marks.routes.js'

// import {
//   helmetConfig,
//   rateLimiter,
//   mongoSanitizeConfig
// } from './middleware/security.middleware.js'
import { helmetConfig, rateLimiter } from './middleware/security.middleware.js'
import homeworkRoutes from './routes/homework.routes.js'
import noticeRoutes   from './routes/notice.routes.js'

dotenv.config()

const app = express()

// ── Security Middleware ──
app.use(helmetConfig)           // HTTP headers secure
// app.use(mongoSanitizeConfig)    // MongoDB injection rokne ke liye

app.use(rateLimiter)            // Rate limiting
app.use(cors())
app.use(express.json())
app.use(express.json({ limit: '10mb' }))  // Body size limit
app.get('/', (req, res) => res.json({ msg: 'Server chal raha hai!' }))

app.use('/api/auth', authRoutes)
app.use('/api/super', superAdminRoutes)
app.use('/api/admin/classes', adminClassRoutes)
// mongoose.connect(process.env.MONGO_URI)
app.use('/api/admin', adminRoutes)
app.use('/api/attendance', attendanceRoutes)
app.use('/api/fees', feesRoutes)
app.use('/api/homework', homeworkRoutes)
app.use('/api/notices',  noticeRoutes)
app.use('/api/marks', marksRoutes)

// ── 404 Handler ──
app.use((req, res) => {
  res.status(404).json({ success: false, msg: 'Route nahi mila' })
})

// ── Global Error Handler ──
app.use((err, req, res, next) => {
  console.error('❌ Global error:', err.message)
  res.status(500).json({ success: false, msg: 'Server error' })
})

 connectDB()
  .then(() => {
    // console.log('MongoDB connected!')
    app.listen(process.env.PORT, () =>
      console.log(`Server running on port ${process.env.PORT}`)
   
    )
  })
  .catch(err => console.log(err))