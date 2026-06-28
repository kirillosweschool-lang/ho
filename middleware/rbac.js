const { hasPermission } = require('../services/permissions');

function requirePermission(moduleName, action = 'can_view') {
  return (req, res, next) => {
    if (!req.session.user) {
      req.session.flash = { type: 'warning', message: 'Please login first.' };
      return res.redirect('/login');
    }

    if (!hasPermission(req.permissions, moduleName, action)) {
      return res.status(403).render('error', {
        title: 'Access denied',
        statusCode: 403,
        message: 'You do not have permission to open this page.'
      });
    }

    return next();
  };
}

module.exports = {
  requirePermission
};
