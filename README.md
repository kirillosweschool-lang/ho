# Compass School Portal — Node.js RBAC Web App

This is a complete starter Node.js web application for a school portal with:

- Professional landing page
- Staff login
- Server-side role-based access control
- CEO, Academic Development, Principal, HOD/Supervisor, Teacher, and Admin roles
- Role-based dashboard cards
- School data, staff, students, and reports pages
- Admin users page
- Roles and permissions page
- MySQL database seed script

## Demo login accounts

After running the seed script, use any of these emails with the same password:

**Password for all demo accounts:** `Admin@12345`

| Role | Email |
|---|---|
| CEO | ceo@school.local |
| Admin | admin@school.local |
| Academic Development | academic@school.local |
| Principal | principal@school.local |
| HOD / Supervisor | hod@school.local |
| Teacher | teacher@school.local |

## Local setup

1. Install Node.js 18 or newer.
2. Create a MySQL database.
3. Copy `.env.example` to `.env` and fill in your database credentials.
4. Install dependencies:

```bash
npm install
```

5. Create tables and demo data:

```bash
npm run seed
```

6. Start the app:

```bash
npm start
```

Open: `http://localhost:3000`

## Hostinger deployment overview

1. Create a MySQL database from hPanel.
2. Upload this project to GitHub.
3. In Hostinger Node.js app deployment, choose **Import Git repository**.
4. Set startup file to `app.js`.
5. Add environment variables from `.env.example` using your real database details.
6. Run install/build commands if Hostinger asks:

```bash
npm install
npm run seed
npm start
```

## Important security note

This project controls access on the server side using role permissions. Do not rely only on hiding buttons in the frontend. Every protected page uses middleware checks before data is shown.

## Change branding/logo

Replace `public/assets/logo.svg` with your official logo/sign while keeping the same filename, or update the image path inside `views/partials/nav.ejs` and `views/landing.ejs`.
