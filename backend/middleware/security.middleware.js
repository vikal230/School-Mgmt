// // import helmet from 'helmet'
// // import rateLimit from 'express-rate-limit'
// // import mongoSanitize from 'express-mongo-sanitize'

// // // ─────────────────────────────────────────
// // // Helmet — HTTP headers secure karo
// // // ─────────────────────────────────────────
// // export const helmetConfig = helmet()

// // // ─────────────────────────────────────────
// // // Rate Limiter — Brute force rokne ke liye
// // // 100 requests per 15 minutes per IP
// // // ─────────────────────────────────────────
// // export const rateLimiter = rateLimit({
// //   windowMs: 15 * 60 * 1000, // 15 minutes
// //   max:      100,
// //   message: {
// //     success: false,
// //     msg:     'Bahut zyada requests — 15 minute baad try karo'
// //   },
// //   standardHeaders: true,
// //   legacyHeaders:   false,
// // })

// // // ─────────────────────────────────────────
// // // Login ke liye strict rate limit
// // // 10 attempts per 15 minutes
// // // ─────────────────────────────────────────
// // export const loginRateLimiter = rateLimit({
// //   windowMs: 15 * 60 * 1000,
// //   max:      10,
// //   message: {
// //     success: false,
// //     msg:     'Bahut zyada login attempts — 15 minute baad try karo'
// //   }
// // })




// import helmet from 'helmet'
// import rateLimit from 'express-rate-limit'

// // ── Helmet ──
// export const helmetConfig = helmet()

// // ── Rate Limiter ──
// export const rateLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   max:      100,
//   message: {
//     success: false,
//     msg:     'Bahut zyada requests — 15 minute baad try karo'
//   },
//   standardHeaders: true,
//   legacyHeaders:   false,
// })

// // ── Login Rate Limiter ──
// export const loginRateLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   max:      10,
//   message: {
//     success: false,
//     msg:     'Bahut zyada login attempts — 15 minute baad try karo'
//   }
// })

// // ─────────────────────────────────────────
// // MongoDB Injection rokne ke liye
// // ─────────────────────────────────────────
// export const mongoSanitizeConfig = mongoSanitize()


import helmet from 'helmet'
import rateLimit from 'express-rate-limit'

export const helmetConfig = helmet()

export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      100,
  message: {
    success: false,
    msg:     'Bahut zyada requests — 15 minute baad try karo'
  },
  standardHeaders: true,
  legacyHeaders:   false,
})

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      10,
  message: {
    success: false,
    msg:     'Bahut zyada login attempts — 15 minute baad try karo'
  }
})
