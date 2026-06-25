const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Load env
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// Middleware
app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/patients',     require('./routes/patients'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/opd',          require('./routes/opd'));
app.use('/api/ipd',          require('./routes/ipd'));
app.use('/api/beds',         require('./routes/beds'));
app.use('/api/prescriptions',require('./routes/prescriptions'));
app.use('/api/lab',          require('./routes/lab'));
app.use('/api/pharmacy',     require('./routes/pharmacy'));
app.use('/api/billing',      require('./routes/billing'));
app.use('/api/staff',        require('./routes/staff'));
app.use('/api/dashboard',    require('./routes/dashboard'));

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'OK', message: 'HMS API running', timestamp: new Date().toISOString() }));

// Error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`\n🏥 HMS Server running on http://localhost:${PORT}\n`));
