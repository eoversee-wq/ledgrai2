const nodemailer = require('nodemailer');
const { getDB } = require('./database');
const { v4: uuid } = require('uuid');
const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD } });

async function sendReport(toEmail, userName, reportData, period) {
  const html = `<div style="font-family:Arial;max-width:600px;margin:0 auto;background:#0a0a0a;color:#e0e0e0;border-radius:12px;overflow:hidden"><div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:30px;text-align:center"><h1 style="margin:0;color:#fff">LedgrAI</h1><p style="color:rgba(255,255,255,0.8)">Your ${period} Financial Report</p></div><div style="padding:30px"><p>Hi ${userName},</p><div style="background:#1a1a2e;border-radius:8px;padding:20px;margin:20px 0"><p>Income: <strong style="color:#22c55e">$${(reportData.total_income||0).toLocaleString()}</strong></p><p>Expenses: <strong style="color:#ef4444">$${(reportData.total_expenses||0).toLocaleString()}</strong></p><p>Net Profit: <strong style="color:#6366f1">$${(reportData.net_profit||0).toLocaleString()}</strong></p></div><h3 style="color:#8b5cf6">AI Analysis</h3><p>${reportData.summary||'Report generated.'}</p></div></div>`;
  await transporter.sendMail({ from: `"LedgrAI" <${process.env.GMAIL_USER}>`, to: toEmail, subject: `Your ${period} Financial Report - LedgrAI`, html });
  getDB().prepare('INSERT INTO email_logs (id,user_id,to_email,subject) VALUES (?,?,?,?)').run(uuid(), null, toEmail, `${period} Report`);
}

async function sendWelcome(toEmail, userName, plan) {
  const html = `<div style="font-family:Arial;max-width:600px;margin:0 auto;background:#0a0a0a;color:#e0e0e0;border-radius:12px;overflow:hidden"><div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:30px;text-align:center"><h1 style="margin:0;color:#fff">Welcome to LedgrAI!</h1></div><div style="padding:30px"><p>Hi ${userName}!</p><p>You are on the <strong>${plan}</strong> plan. Log in to start!</p></div></div>`;
  await transporter.sendMail({ from: `"LedgrAI" <${process.env.GMAIL_USER}>`, to: toEmail, subject: 'Welcome to LedgrAI!', html });
}

module.exports = { sendReport, sendWelcome };
