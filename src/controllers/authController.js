const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const config = require('../config');
const logger = require('../utils/logger');
const { loginSchema } = require('../utils/validation');

// Uzunligi har xil satrlarni ham vaqt bo'yicha xavfsiz solishtirish
function safeEqual(a, b) {
  const hash = (value) => crypto.createHash('sha256').update(String(value)).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

class AuthController {
  async login(req, res, next) {
    try {
      if (!config.isAuthConfigured) {
        return res.status(503).json({
          success: false,
          message: 'Server sozlanmagan: JWT_SECRET va ADMIN_PASSWORD muhit o\'zgaruvchilarini kiriting.',
        });
      }

      const { username, password } = loginSchema.parse(req.body);
      const cleanUsername = username.trim();
      const cleanPassword = password.trim();

      let admin = null;

      if (cleanUsername.toLowerCase() === config.adminUsername.toLowerCase()) {
        // Asosiy admin paroli faqat ADMIN_PASSWORD orqali belgilanadi
        if (safeEqual(cleanPassword, config.adminPassword)) {
          admin = { id: config.envAdminId, username: config.adminUsername };
        }
      } else {
        try {
          const dbAdmin = await prisma.admin.findFirst({
            where: {
              username: {
                equals: cleanUsername,
                mode: 'insensitive',
              },
            },
          });
          if (dbAdmin && (await bcrypt.compare(cleanPassword, dbAdmin.password))) {
            admin = { id: dbAdmin.id, username: dbAdmin.username };
          }
        } catch (dbErr) {
          logger.warn('Database login query warning:', dbErr.message);
        }
      }

      if (!admin) {
        return res.status(401).json({
          success: false,
          message: 'Login yoki parol noto\'g\'ri.',
        });
      }

      const token = jwt.sign(admin, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

      return res.status(200).json({
        success: true,
        message: 'Tizimga muvaffaqiyatli kirildi.',
        token,
        admin,
      });
    } catch (error) {
      next(error);
    }
  }

  async me(req, res, next) {
    try {
      return res.status(200).json({
        success: true,
        admin: req.admin,
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res) {
    return res.status(200).json({
      success: true,
      message: 'Tizimdan chiqildi.',
    });
  }
}

module.exports = new AuthController();
