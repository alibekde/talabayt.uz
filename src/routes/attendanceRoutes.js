const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const authMiddleware = require('../middleware/authMiddleware');
const { liveStreamAuth } = authMiddleware;

// Real-time live SSE stream (accessible for authorized admin web panels)
router.post('/live-ticket', authMiddleware, attendanceController.createLiveTicket);
router.get('/live-stream', liveStreamAuth, attendanceController.liveStream);

// Active attendance state
router.get('/active', authMiddleware, attendanceController.getActiveAttendance);
router.get('/current', authMiddleware, attendanceController.getActiveAttendance);

// Start a new 30s attendance session
router.post('/', authMiddleware, attendanceController.startAttendance);
router.post('/start', authMiddleware, attendanceController.startAttendance);

// Close active attendance manually
router.post('/close', authMiddleware, attendanceController.closeAttendance);
router.post('/:id/close', authMiddleware, attendanceController.closeAttendance);

// Attendance history list
router.get('/history', authMiddleware, attendanceController.getAttendanceHistory);

// Single attendance session detail, present list & absent list
router.get('/:id', authMiddleware, attendanceController.getAttendanceById);
router.get('/:id/present', authMiddleware, attendanceController.getAttendancePresent);
router.get('/:id/absent', authMiddleware, attendanceController.getAttendanceAbsent);

// Mark attendance (faqat admin; talabalar davomatdan Telegram bot orqali o'tadi)
router.post('/mark', authMiddleware, attendanceController.markAttendance);
router.post('/:id/check', authMiddleware, attendanceController.markAttendance);

module.exports = router;
