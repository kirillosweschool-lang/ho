const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { redirectIfAuthenticated } = require('../middleware/auth');

const router = express.Router();

router.get('/login', redirectIfAuthenticated, (req, res) => {
  res.render('login', { title: 'Staff Login' });
});

router.post('/login', redirectIfAuthenticated, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const rows = await query(
      `SELECT u.id, u.name, u.email, u.password_hash, u.status, u.role_id,
              u.school_id, u.department_id, u.class_name,
              r.name AS role_name, r.display_name AS role_display_name,
              s.name AS school_name, d.name AS department_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN schools s ON s.id = u.school_id
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.email = ?
       LIMIT 1`,
      [email]
    );

    const user = rows[0];
    if (!user || user.status !== 'active') {
      req.session.flash = { type: 'danger', message: 'Invalid login or inactive account.' };
      return res.redirect('/login');
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      req.session.flash = { type: 'danger', message: 'Invalid email or password.' };
      return res.redirect('/login');
    }

    delete user.password_hash;
    req.session.user = user;
    req.session.flash = { type: 'success', message: `Welcome back, ${user.name}.` };
    return res.redirect('/dashboard');
  } catch (error) {
    return next(error);
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

module.exports = router;
