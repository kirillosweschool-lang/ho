const express = require('express');
const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

router.get('/admin/users', requireAuth, requirePermission('admin_users'), async (req, res, next) => {
  try {
    const users = await query(
      `SELECT u.id, u.name, u.email, u.status, u.class_name, u.created_at,
              r.display_name AS role_name,
              s.name AS school_name,
              d.name AS department_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       LEFT JOIN schools s ON s.id = u.school_id
       LEFT JOIN departments d ON d.id = u.department_id
       ORDER BY u.created_at DESC, u.name`
    );

    res.render('admin-users', { title: 'Admin Users', users });
  } catch (error) {
    next(error);
  }
});

router.get('/admin/users/new', requireAuth, requirePermission('admin_users', 'can_edit'), async (req, res, next) => {
  try {
    const roles = await query('SELECT id, display_name FROM roles ORDER BY display_name');
    const schools = await query('SELECT id, name FROM schools ORDER BY name');
    const departments = await query('SELECT id, name FROM departments ORDER BY name');
    res.render('admin-user-form', { title: 'Create User', roles, schools, departments });
  } catch (error) {
    next(error);
  }
});

router.post('/admin/users', requireAuth, requirePermission('admin_users', 'can_edit'), async (req, res, next) => {
  try {
    const { name, email, password, role_id, school_id, department_id, class_name } = req.body;

    if (!name || !email || !password || !role_id) {
      req.session.flash = { type: 'danger', message: 'Name, email, password, and role are required.' };
      return res.redirect('/admin/users/new');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await query(
      `INSERT INTO users (name, email, password_hash, role_id, school_id, department_id, class_name, status)
       VALUES (?, ?, ?, ?, NULLIF(?, ''), NULLIF(?, ''), NULLIF(?, ''), 'active')`,
      [name, email, passwordHash, role_id, school_id || '', department_id || '', class_name || '']
    );

    req.session.flash = { type: 'success', message: 'User created successfully.' };
    return res.redirect('/admin/users');
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      req.session.flash = { type: 'danger', message: 'This email already exists.' };
      return res.redirect('/admin/users/new');
    }
    return next(error);
  }
});

router.post('/admin/users/:id/status', requireAuth, requirePermission('admin_users', 'can_edit'), async (req, res, next) => {
  try {
    const { status } = req.body;
    const safeStatus = status === 'inactive' ? 'inactive' : 'active';
    await query('UPDATE users SET status = ? WHERE id = ?', [safeStatus, req.params.id]);
    req.session.flash = { type: 'success', message: 'User status updated.' };
    return res.redirect('/admin/users');
  } catch (error) {
    next(error);
  }
});

router.get('/admin/roles', requireAuth, requirePermission('roles'), async (req, res, next) => {
  try {
    const roles = await query('SELECT id, name, display_name FROM roles ORDER BY display_name');
    const permissions = await query(
      `SELECT rp.role_id, rp.module_name, rp.can_view, rp.can_edit, rp.can_delete
       FROM role_permissions rp
       ORDER BY rp.role_id, rp.module_name`
    );

    const permissionMap = permissions.reduce((map, permission) => {
      if (!map[permission.role_id]) map[permission.role_id] = [];
      map[permission.role_id].push(permission);
      return map;
    }, {});

    res.render('roles', { title: 'Roles & Permissions', roles, permissionMap });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
