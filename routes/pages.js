const express = require('express');
const { query } = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');
const { buildScopeFilter, describeScope } = require('../services/scope');
const { hasPermission } = require('../services/permissions');

const router = express.Router();

router.get('/', (req, res) => {
  res.render('landing', { title: 'Home' });
});

router.get('/dashboard', requireAuth, requirePermission('dashboard'), async (req, res, next) => {
  try {
    const user = req.session.user;
    const cards = [];

    if (hasPermission(req.permissions, 'school_data')) {
      const schoolScope = buildScopeFilter(user, 'school_data', 's');
      const rows = await query(`SELECT COUNT(*) AS total FROM schools s ${schoolScope.where}`, schoolScope.params);
      cards.push({ title: 'Schools', value: rows[0].total, link: '/school-data', label: 'School Data' });
    }

    if (hasPermission(req.permissions, 'staff')) {
      const staffScope = buildScopeFilter(user, 'staff', 't');
      const rows = await query(`SELECT COUNT(*) AS total FROM teachers t ${staffScope.where}`, staffScope.params);
      cards.push({ title: 'Staff Members', value: rows[0].total, link: '/staff', label: 'Staff Data' });
    }

    if (hasPermission(req.permissions, 'students')) {
      const studentScope = buildScopeFilter(user, 'students', 'st');
      const rows = await query(`SELECT COUNT(*) AS total, ROUND(AVG(progress_percent), 1) AS avg_progress, ROUND(AVG(attendance_percent), 1) AS avg_attendance FROM students st ${studentScope.where}`, studentScope.params);
      cards.push({ title: 'Students', value: rows[0].total, link: '/students', label: 'Student Data' });
      cards.push({ title: 'Avg. Progress', value: `${rows[0].avg_progress || 0}%`, link: '/students', label: 'Progress' });
      cards.push({ title: 'Avg. Attendance', value: `${rows[0].avg_attendance || 0}%`, link: '/students', label: 'Attendance' });
    }

    if (hasPermission(req.permissions, 'reports')) {
      const reportScope = buildScopeFilter(user, 'reports', 'r');
      const rows = await query(`SELECT COUNT(*) AS total FROM reports r ${reportScope.where}`, reportScope.params);
      cards.push({ title: 'Reports', value: rows[0].total, link: '/reports', label: 'Reports' });
    }

    res.render('dashboard', {
      title: 'Dashboard',
      cards,
      scopeLabel: describeScope(user)
    });
  } catch (error) {
    next(error);
  }
});

router.get('/school-data', requireAuth, requirePermission('school_data'), async (req, res, next) => {
  try {
    const scope = buildScopeFilter(req.session.user, 'school_data', 's');
    const schools = await query(
      `SELECT s.id, s.name, s.city,
              COUNT(DISTINCT st.id) AS students_count,
              COUNT(DISTINCT t.id) AS teachers_count,
              ROUND(AVG(st.progress_percent), 1) AS avg_progress,
              ROUND(AVG(st.attendance_percent), 1) AS avg_attendance
       FROM schools s
       LEFT JOIN students st ON st.school_id = s.id
       LEFT JOIN teachers t ON t.school_id = s.id
       ${scope.where}
       GROUP BY s.id, s.name, s.city
       ORDER BY s.name`,
      scope.params
    );

    res.render('school-data', { title: 'School Data', schools });
  } catch (error) {
    next(error);
  }
});

router.get('/staff', requireAuth, requirePermission('staff'), async (req, res, next) => {
  try {
    const scope = buildScopeFilter(req.session.user, 'staff', 't');
    const staff = await query(
      `SELECT t.id, t.name, t.title, t.evaluation_score, t.status,
              s.name AS school_name, d.name AS department_name
       FROM teachers t
       LEFT JOIN schools s ON s.id = t.school_id
       LEFT JOIN departments d ON d.id = t.department_id
       ${scope.where}
       ORDER BY s.name, d.name, t.name`,
      scope.params
    );

    res.render('staff', { title: 'Staff Data', staff });
  } catch (error) {
    next(error);
  }
});

router.get('/students', requireAuth, requirePermission('students'), async (req, res, next) => {
  try {
    const scope = buildScopeFilter(req.session.user, 'students', 'st');
    const students = await query(
      `SELECT st.id, st.full_name, st.student_code, st.year_level, st.class_name,
              st.attendance_percent, st.progress_percent, st.risk_status,
              s.name AS school_name
       FROM students st
       LEFT JOIN schools s ON s.id = st.school_id
       ${scope.where}
       ORDER BY s.name, st.year_level, st.class_name, st.full_name`,
      scope.params
    );

    res.render('students', { title: 'Students', students });
  } catch (error) {
    next(error);
  }
});

router.get('/reports', requireAuth, requirePermission('reports'), async (req, res, next) => {
  try {
    const scope = buildScopeFilter(req.session.user, 'reports', 'r');
    const reports = await query(
      `SELECT r.id, r.title, r.report_type, r.summary, r.created_at,
              s.name AS school_name, u.name AS created_by
       FROM reports r
       LEFT JOIN schools s ON s.id = r.school_id
       LEFT JOIN users u ON u.id = r.created_by_user_id
       ${scope.where}
       ORDER BY r.created_at DESC`,
      scope.params
    );

    res.render('reports', { title: 'Reports', reports });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
