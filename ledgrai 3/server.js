require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const path = require('path');
const { initDB } = require('./services/database');
const authRoutes = require('./routes/auth');
const bookkeepingRoutes = require('./routes/bookkeeping');
const stripeRoutes = require('./routes/stripe');
const socialRoutes = require('./routes/social');
const dashboardRoutes = require('./routes/dashboard');
const emailRoutes = require('./routes/email');

const app = express();
const PORT = process.env.PORT || 3000;
initDB();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(morgan('dev'));
app.use(cookieParser());
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/bookkeeping', bookkeepingRoutes);
app.use('/api/stripe', stripeRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/email', emailRoutes);

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.listen(PORT, '0.0.0.0', () => console.log('LedgrAI running on port ' + PORT));
