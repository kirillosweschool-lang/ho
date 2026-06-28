require('dotenv').config();

const path = require('path');
const express = require('express');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const methodOverride = require('method-override');

const { dbConfig } = require('./config/db');
const { attachUserAndPermissions } = require('./middleware/auth');
const pageRoutes = require('./routes/pages');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

const app = express();
const port = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(helmet({ contentSecurityPolicy: false }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 300 }));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

const sessionStore = new MySQLStore({
  host: dbConfig.host,
  port: dbConfig.port,
  user: dbConfig.user,
  password: dbConfig.password,
  database: dbConfig.database
});

app.use(session({
  key: 'school_portal.sid',
  secret: process.env.SESSION_SECRET || 'change_this_secret_in_env',
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 8
  }
}));

app.use(attachUserAndPermissions);

app.use(pageRoutes);
app.use(authRoutes);
app.use(adminRoutes);

app.use((req, res) => {
  res.status(404).render('error', {
    title: 'Page not found',
    statusCode: 404,
    message: 'The page you are looking for does not exist.'
  });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).render('error', {
    title: 'Server error',
    statusCode: 500,
    message: 'Something went wrong. Please check the server logs.'
  });
});

app.listen(port, () => {
  console.log(`School portal running on port ${port}`);
});
