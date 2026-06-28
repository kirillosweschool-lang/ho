require('dotenv').config();

const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const dbName = process.env.DB_NAME || 'school_portal';
const rootConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  multipleStatements: true
};

const appConfig = {
  ...rootConfig,
  database: dbName
};

const modules = [
  'dashboard',
  'school_data',
  'staff',
  'students',
  'reports',
  'admin_users',
  'roles',
  'curriculum',
  'assessments'
];

const permissionMatrix = {
  ceo: {
    dashboard: [1, 0, 0], school_data: [1, 1, 0], staff: [1, 1, 0], students: [1, 1, 0], reports: [1, 1, 0],
    admin_users: [1, 0, 0], roles: [1, 0, 0], curriculum: [1, 1, 0], assessments: [1, 1, 0]
  },
  admin: {
    dashboard: [1, 1, 1], school_data: [1, 1, 1], staff: [1, 1, 1], students: [1, 1, 1], reports: [1, 1, 1],
    admin_users: [1, 1, 1], roles: [1, 1, 1], curriculum: [1, 1, 1], assessments: [1, 1, 1]
  },
  academic_development: {
    dashboard: [1, 0, 0], school_data: [1, 0, 0], staff: [1, 1, 0], students: [1, 0, 0], reports: [1, 1, 0],
    admin_users: [0, 0, 0], roles: [0, 0, 0], curriculum: [1, 1, 0], assessments: [1, 1, 0]
  },
  principal: {
    dashboard: [1, 0, 0], school_data: [1, 0, 0], staff: [1, 0, 0], students: [1, 0, 0], reports: [1, 1, 0],
    admin_users: [0, 0, 0], roles: [0, 0, 0], curriculum: [1, 0, 0], assessments: [1, 0, 0]
  },
  hod_supervisor: {
    dashboard: [1, 0, 0], school_data: [1, 0, 0], staff: [1, 0, 0], students: [1, 0, 0], reports: [1, 0, 0],
    admin_users: [0, 0, 0], roles: [0, 0, 0], curriculum: [1, 0, 0], assessments: [1, 0, 0]
  },
  teacher: {
    dashboard: [1, 0, 0], school_data: [0, 0, 0], staff: [0, 0, 0], students: [1, 0, 0], reports: [1, 0, 0],
    admin_users: [0, 0, 0], roles: [0, 0, 0], curriculum: [1, 0, 0], assessments: [1, 0, 0]
  }
};

async function main() {
  const rootConnection = await mysql.createConnection(rootConfig);
  await rootConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await rootConnection.end();

  const db = await mysql.createConnection(appConfig);

  await db.query(`
    CREATE TABLE IF NOT EXISTS schools (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL UNIQUE,
      city VARCHAR(100) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS departments (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL UNIQUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS roles (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(80) NOT NULL UNIQUE,
      display_name VARCHAR(120) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      email VARCHAR(190) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      role_id INT NOT NULL,
      school_id INT NULL,
      department_id INT NULL,
      class_name VARCHAR(50) NULL,
      status ENUM('active','inactive') DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id),
      CONSTRAINT fk_users_school FOREIGN KEY (school_id) REFERENCES schools(id),
      CONSTRAINT fk_users_department FOREIGN KEY (department_id) REFERENCES departments(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS role_permissions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      role_id INT NOT NULL,
      module_name VARCHAR(100) NOT NULL,
      can_view TINYINT(1) DEFAULT 0,
      can_edit TINYINT(1) DEFAULT 0,
      can_delete TINYINT(1) DEFAULT 0,
      UNIQUE KEY uniq_role_module (role_id, module_name),
      CONSTRAINT fk_permissions_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS teachers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NULL,
      name VARCHAR(150) NOT NULL,
      title VARCHAR(150) NOT NULL,
      school_id INT NOT NULL,
      department_id INT NOT NULL,
      evaluation_score DECIMAL(3,2) DEFAULT 0,
      status ENUM('active','inactive') DEFAULT 'active',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_teacher_name_school (name, school_id),
      CONSTRAINT fk_teachers_user FOREIGN KEY (user_id) REFERENCES users(id),
      CONSTRAINT fk_teachers_school FOREIGN KEY (school_id) REFERENCES schools(id),
      CONSTRAINT fk_teachers_department FOREIGN KEY (department_id) REFERENCES departments(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS students (
      id INT AUTO_INCREMENT PRIMARY KEY,
      full_name VARCHAR(150) NOT NULL,
      student_code VARCHAR(80) NOT NULL UNIQUE,
      school_id INT NOT NULL,
      year_level VARCHAR(50) NOT NULL,
      class_name VARCHAR(50) NOT NULL,
      attendance_percent DECIMAL(5,2) DEFAULT 0,
      progress_percent DECIMAL(5,2) DEFAULT 0,
      risk_status ENUM('Excellent','On Track','Needs Support','Critical') DEFAULT 'On Track',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_students_school FOREIGN KEY (school_id) REFERENCES schools(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

    CREATE TABLE IF NOT EXISTS reports (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(180) NOT NULL,
      report_type VARCHAR(100) NOT NULL,
      school_id INT NOT NULL,
      created_by_user_id INT NULL,
      summary TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_reports_school FOREIGN KEY (school_id) REFERENCES schools(id),
      CONSTRAINT fk_reports_user FOREIGN KEY (created_by_user_id) REFERENCES users(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);

  const schools = [
    ['Jasminoura Main School', 'Cairo'],
    ['Jasminoura Alexandria School', 'Alexandria'],
    ['Jasminoura Minia School', 'Minia']
  ];

  for (const school of schools) {
    await db.execute(
      `INSERT INTO schools (name, city) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE city = VALUES(city)`,
      school
    );
  }

  const departments = ['IT', 'Hospitality', 'English', 'Academic Development'];
  for (const department of departments) {
    await db.execute(
      `INSERT INTO departments (name) VALUES (?)
       ON DUPLICATE KEY UPDATE name = VALUES(name)`,
      [department]
    );
  }

  const roles = [
    ['ceo', 'CEO'],
    ['admin', 'System Admin'],
    ['academic_development', 'Academic Development'],
    ['principal', 'Principal'],
    ['hod_supervisor', 'HOD / Supervisor'],
    ['teacher', 'Teacher']
  ];

  for (const role of roles) {
    await db.execute(
      `INSERT INTO roles (name, display_name) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE display_name = VALUES(display_name)`,
      role
    );
  }

  const [roleRows] = await db.query('SELECT id, name FROM roles');
  const roleIds = Object.fromEntries(roleRows.map((role) => [role.name, role.id]));

  for (const roleName of Object.keys(permissionMatrix)) {
    const roleId = roleIds[roleName];
    for (const moduleName of modules) {
      const [canView, canEdit, canDelete] = permissionMatrix[roleName][moduleName] || [0, 0, 0];
      await db.execute(
        `INSERT INTO role_permissions (role_id, module_name, can_view, can_edit, can_delete)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE can_view = VALUES(can_view), can_edit = VALUES(can_edit), can_delete = VALUES(can_delete)`,
        [roleId, moduleName, canView, canEdit, canDelete]
      );
    }
  }

  const [schoolRows] = await db.query('SELECT id, name FROM schools');
  const [departmentRows] = await db.query('SELECT id, name FROM departments');
  const schoolIds = Object.fromEntries(schoolRows.map((school) => [school.name, school.id]));
  const departmentIds = Object.fromEntries(departmentRows.map((department) => [department.name, department.id]));

  const passwordHash = await bcrypt.hash('Admin@12345', 12);

  const users = [
    ['CEO User', 'ceo@school.local', roleIds.ceo, null, null, null],
    ['System Admin', 'admin@school.local', roleIds.admin, null, null, null],
    ['Academic Development User', 'academic@school.local', roleIds.academic_development, null, departmentIds['Academic Development'], null],
    ['Principal User', 'principal@school.local', roleIds.principal, schoolIds['Jasminoura Main School'], null, null],
    ['HOD User', 'hod@school.local', roleIds.hod_supervisor, schoolIds['Jasminoura Main School'], departmentIds.IT, null],
    ['Teacher User', 'teacher@school.local', roleIds.teacher, schoolIds['Jasminoura Main School'], departmentIds.IT, 'G10-A']
  ];

  for (const user of users) {
    await db.execute(
      `INSERT INTO users (name, email, password_hash, role_id, school_id, department_id, class_name, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
       ON DUPLICATE KEY UPDATE name = VALUES(name), role_id = VALUES(role_id), school_id = VALUES(school_id), department_id = VALUES(department_id), class_name = VALUES(class_name), status = 'active'`,
      [user[0], user[1], passwordHash, user[2], user[3], user[4], user[5]]
    );
  }

  const [userRows] = await db.query('SELECT id, email FROM users');
  const userIds = Object.fromEntries(userRows.map((user) => [user.email, user.id]));

  const teachers = [
    [userIds['teacher@school.local'], 'Teacher User', 'IT Teacher', schoolIds['Jasminoura Main School'], departmentIds.IT, 4.7],
    [null, 'Mariam Adel', 'English Teacher', schoolIds['Jasminoura Main School'], departmentIds.English, 4.4],
    [null, 'Ahmed Samir', 'Hospitality Instructor', schoolIds['Jasminoura Alexandria School'], departmentIds.Hospitality, 4.6],
    [null, 'Nour Hassan', 'IT Instructor', schoolIds['Jasminoura Minia School'], departmentIds.IT, 4.2]
  ];

  for (const teacher of teachers) {
    await db.execute(
      `INSERT INTO teachers (user_id, name, title, school_id, department_id, evaluation_score)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), title = VALUES(title), evaluation_score = VALUES(evaluation_score)`,
      teacher
    );
  }

  const students = [
    ['Youssef Ali', 'ST-1001', schoolIds['Jasminoura Main School'], 'Grade 10', 'G10-A', 96, 94, 'Excellent'],
    ['Salma Mohamed', 'ST-1002', schoolIds['Jasminoura Main School'], 'Grade 10', 'G10-A', 92, 89, 'On Track'],
    ['Omar Khaled', 'ST-1003', schoolIds['Jasminoura Main School'], 'Grade 10', 'G10-B', 84, 78, 'Needs Support'],
    ['Laila Mostafa', 'ST-2001', schoolIds['Jasminoura Alexandria School'], 'Grade 11', 'G11-A', 98, 96, 'Excellent'],
    ['Karim Fouad', 'ST-3001', schoolIds['Jasminoura Minia School'], 'Grade 10', 'G10-A', 81, 74, 'Needs Support']
  ];

  for (const student of students) {
    await db.execute(
      `INSERT INTO students (full_name, student_code, school_id, year_level, class_name, attendance_percent, progress_percent, risk_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE full_name = VALUES(full_name), attendance_percent = VALUES(attendance_percent), progress_percent = VALUES(progress_percent), risk_status = VALUES(risk_status)`,
      student
    );
  }

  const reports = [
    ['Monthly School Progress', 'Progress', schoolIds['Jasminoura Main School'], userIds['academic@school.local'], 'Overall student progress is strong with a few students needing support.'],
    ['Teacher Observation Summary', 'Staff Performance', schoolIds['Jasminoura Main School'], userIds['academic@school.local'], 'Most teachers show strong lesson planning and active learning practices.'],
    ['Hospitality Practical Training Report', 'Practical Training', schoolIds['Jasminoura Alexandria School'], userIds['academic@school.local'], 'Students are progressing well in hands-on training and guest service practice.']
  ];

  for (const report of reports) {
    await db.execute(
      `INSERT INTO reports (title, report_type, school_id, created_by_user_id, summary)
       SELECT ?, ?, ?, ?, ?
       WHERE NOT EXISTS (SELECT 1 FROM reports WHERE title = ? AND school_id = ?)`,
      [...report, report[0], report[2]]
    );
  }

  await db.end();
  console.log('Database seeded successfully.');
  console.log('Demo password for all accounts: Admin@12345');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
