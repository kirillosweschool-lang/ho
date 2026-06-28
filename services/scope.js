const TOP_LEVEL_ROLES = ['ceo', 'admin', 'academic_development'];

function column(alias, name) {
  return alias ? `${alias}.${name}` : name;
}

function buildScopeFilter(user, entity, alias = '') {
  if (!user) {
    return { where: 'WHERE 1 = 0', params: [] };
  }

  const role = user.role_name;

  if (TOP_LEVEL_ROLES.includes(role)) {
    return { where: '', params: [] };
  }

  if (role === 'principal') {
    return {
      where: `WHERE ${column(alias, 'school_id')} = ?`,
      params: [user.school_id]
    };
  }

  if (role === 'hod_supervisor') {
    if (entity === 'staff') {
      return {
        where: `WHERE ${column(alias, 'school_id')} = ? AND ${column(alias, 'department_id')} = ?`,
        params: [user.school_id, user.department_id]
      };
    }
    return {
      where: `WHERE ${column(alias, 'school_id')} = ?`,
      params: [user.school_id]
    };
  }

  if (role === 'teacher') {
    if (entity === 'staff') {
      return {
        where: `WHERE ${column(alias, 'user_id')} = ?`,
        params: [user.id]
      };
    }

    if (entity === 'students' && user.class_name) {
      return {
        where: `WHERE ${column(alias, 'school_id')} = ? AND ${column(alias, 'class_name')} = ?`,
        params: [user.school_id, user.class_name]
      };
    }

    return {
      where: `WHERE ${column(alias, 'school_id')} = ?`,
      params: [user.school_id]
    };
  }

  return { where: 'WHERE 1 = 0', params: [] };
}

function describeScope(user) {
  if (!user) return 'No access';

  const labels = {
    ceo: 'All schools and all organization data',
    admin: 'System administration and all organization data',
    academic_development: 'Academic development data across schools',
    principal: 'Only the assigned school',
    hod_supervisor: 'Assigned school and department scope',
    teacher: 'Assigned school/class scope'
  };

  return labels[user.role_name] || 'Limited access';
}

module.exports = {
  buildScopeFilter,
  describeScope
};
