const { query } = require('../config/db');

async function getPermissionsForRole(roleId) {
  const rows = await query(
    `SELECT module_name, can_view, can_edit, can_delete
     FROM role_permissions
     WHERE role_id = ?`,
    [roleId]
  );

  return rows.reduce((map, row) => {
    map[row.module_name] = {
      can_view: Boolean(row.can_view),
      can_edit: Boolean(row.can_edit),
      can_delete: Boolean(row.can_delete)
    };
    return map;
  }, {});
}

function hasPermission(permissionMap, moduleName, action = 'can_view') {
  return Boolean(permissionMap?.[moduleName]?.[action]);
}

module.exports = {
  getPermissionsForRole,
  hasPermission
};
