const { getPermissionsForRole } = require('../services/permissions');

function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.session.flash = { type: 'warning', message: 'Please login first.' };
    return res.redirect('/login');
  }
  return next();
}

function redirectIfAuthenticated(req, res, next) {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }
  return next();
}

async function attachUserAndPermissions(req, res, next) {
  try {
    res.locals.currentPath = req.path;
    res.locals.appName = process.env.APP_NAME || 'Compass School Portal';
    res.locals.user = req.session.user || null;
    res.locals.permissions = {};

    if (req.session.flash) {
      res.locals.flash = req.session.flash;
      delete req.session.flash;
    } else {
      res.locals.flash = null;
    }

    if (req.session.user?.role_id) {
      req.permissions = await getPermissionsForRole(req.session.user.role_id);
      res.locals.permissions = req.permissions;
    } else {
      req.permissions = {};
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  requireAuth,
  redirectIfAuthenticated,
  attachUserAndPermissions
};
