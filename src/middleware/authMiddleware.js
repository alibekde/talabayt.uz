const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../config/database');

const LIVE_STREAM_AUDIENCE = 'attendance-live-stream';

async function authMiddleware(req, res, next) {
  try {
    if (!config.isAuthConfigured) {
      return res.status(401).json({
        success: false,
        message: 'Server sozlanmagan: JWT_SECRET va ADMIN_PASSWORD muhit o\'zgaruvchilarini kiriting.',
      });
    }

    let token = null;

    // Check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Avtorizatsiyadan o\'tilmagan. Iltimos, tizimga kiring.',
      });
    }

    const decoded = jwt.verify(token, config.jwtSecret);
    let admin = null;

    if (decoded.id === config.envAdminId) {
      admin = { id: decoded.id, username: decoded.username, createdAt: new Date() };
    } else if (decoded.id) {
      admin = await prisma.admin.findUnique({
        where: { id: decoded.id },
        select: { id: true, username: true, createdAt: true },
      });
    }

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin hisobi topilmadi.',
      });
    }

    req.admin = admin;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Yaroqsiz yoki muddati o\'tgan token.',
    });
  }
}

// EventSource sarlavha yubora olmaydi, shuning uchun jonli oqimga
// faqat bir daqiqa yashaydigan alohida chipta bilan ulaniladi.
function createLiveStreamTicket() {
  return jwt.sign({}, config.jwtSecret, { audience: LIVE_STREAM_AUDIENCE, expiresIn: '60s' });
}

function liveStreamAuth(req, res, next) {
  try {
    if (!config.isAuthConfigured) throw new Error('auth not configured');
    jwt.verify(String(req.query.ticket || ''), config.jwtSecret, { audience: LIVE_STREAM_AUDIENCE });
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Jonli oqim uchun ruxsat yo\'q.',
    });
  }
}

module.exports = authMiddleware;
module.exports.createLiveStreamTicket = createLiveStreamTicket;
module.exports.liveStreamAuth = liveStreamAuth;
