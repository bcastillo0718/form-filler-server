const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

// Allow requests from anywhere
app.use(require('cors')());
app.use(express.json());

// Simple storage (in memory - resets when server restarts)
let users = [
  {
    email: 'admin@formfiller.com',
    password: 'admin123',
    credits: 100,
    creditsUsed: 0,
    isAdmin: true
  }
];

let usageLogs = [];

// 1. Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    res.json({
      success: true,
      token: 'simple-token-' + email,
      credits: user.credits,
      isAdmin: user.isAdmin
    });
  } else {
    res.json({ success: false, message: 'Wrong email or password' });
  }
});

// 2. Register
app.post('/api/register', (req, res) => {
  const { email, password } = req.body;
  
  if (users.find(u => u.email === email)) {
    return res.json({ success: false, message: 'Email already exists' });
  }
  
  users.push({
    email: email,
    password: password,
    credits: 0,
    creditsUsed: 0,
    isAdmin: false
  });
  
  res.json({ success: true, message: 'Registered successfully' });
});

// 3. Track entry usage
app.post('/api/track-entry', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const email = token.replace('simple-token-', '');
  
  const user = users.find(u => u.email === email);
  
  if (user && user.credits > 0) {
    user.credits--;
    user.creditsUsed++;
    
    usageLogs.push({
      email: email,
      action: 'used_entry',
      timestamp: new Date()
    });
    
    res.json({ success: true, newBalance: user.credits });
  } else {
    res.json({ success: false, message: 'No credits left' });
  }
});

// 4. Admin stats
app.get('/api/admin/stats', (req, res) => {
  const totalEntriesUsed = users.reduce((sum, user) => sum + user.creditsUsed, 0);
  
  res.json({
    success: true,
    totalUsers: users.length,
    totalEntriesUsed: totalEntriesUsed,
    totalRevenue: (totalEntriesUsed * 0.2).toFixed(2),
    users: users.map(user => ({
      email: user.email,
      creditsUsed: user.creditsUsed,
      creditsRemaining: user.credits,
      lastActive: new Date().toISOString()
    }))
  });
});

// 5. Add credits
app.post('/api/admin/add-credits', (req, res) => {
  const { userEmail, credits } = req.body;
  
  const user = users.find(u => u.email === userEmail);
  if (user) {
    user.credits += parseInt(credits);
    res.json({ success: true, message: 'Credits added!' });
  } else {
    res.json({ success: false, message: 'User not found' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log('✅ Simple server running on http://localhost:3000');
  console.log('👑 Admin login: admin@formfiller.com / admin123');
});