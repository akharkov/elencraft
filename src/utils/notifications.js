const https = require('https');
const nodemailer = require('nodemailer');
const db = require('../db/init');

// Send Telegram notification
async function sendTelegramNotification(orderId, productName, customerName, customerPhone, comment) {
  const settings = db.prepare('SELECT * FROM site_settings WHERE setting_key IN (?, ?)').all('telegram_bot_token', 'telegram_chat_id');
  const token = settings.find(s => s.setting_key === 'telegram_bot_token')?.setting_value;
  const chatId = settings.find(s => s.setting_key === 'telegram_chat_id')?.setting_value;
  
  if (!token || !chatId) {
    console.log('Telegram not configured');
    return;
  }
  
  const text = `🛍️ *Новый заказ #${orderId}*\n\n` +
    `📦 Товар: *${productName}*\n` +
    `👤 Имя: *${customerName}*\n` +
    `📱 Телефон: *${customerPhone}*\n` +
    (comment ? `💬 Комментарий: *${comment}*\n` : '') +
    `\n⏰ ${new Date().toLocaleString('ru-RU')}`;
  
  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const data = JSON.stringify({
    chat_id: chatId,
    text: text,
    parse_mode: 'Markdown'
  });
  
  return new Promise((resolve, reject) => {
    const req = https.request(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve(JSON.parse(body));
        } else {
          reject(new Error(`Telegram API error: ${res.statusCode}`));
        }
      });
    });
    
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

// Send email notification
async function sendEmailNotification(orderId, productName, customerName, customerPhone, comment) {
  const settings = db.prepare('SELECT * FROM site_settings WHERE setting_key IN (?, ?, ?, ?, ?)').all(
    'email_smtp_host', 'email_smtp_port', 'email_smtp_user', 'email_smtp_pass', 'email_from'
  );
  
  const smtpHost = settings.find(s => s.setting_key === 'email_smtp_host')?.setting_value;
  const smtpPort = settings.find(s => s.setting_key === 'email_smtp_port')?.setting_value;
  const smtpUser = settings.find(s => s.setting_key === 'email_smtp_user')?.setting_value;
  const smtpPass = settings.find(s => s.setting_key === 'email_smtp_pass')?.setting_value;
  const emailFrom = settings.find(s => s.setting_key === 'email_from')?.setting_value;
  
  if (!smtpUser || !smtpPass) {
    console.log('Email not configured');
    return;
  }
  
  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: parseInt(smtpPort),
    secure: false,
    auth: {
      user: smtpUser,
      pass: smtpPass
    }
  });
  
  const mailOptions = {
    from: emailFrom,
    to: smtpUser,
    subject: `🛍️ Новый заказ #${orderId}`,
    html: `
      <h2>Новый заказ #${orderId}</h2>
      <table>
        <tr><td><strong>Товар:</strong></td><td>${productName}</td></tr>
        <tr><td><strong>Имя:</strong></td><td>${customerName}</td></tr>
        <tr><td><strong>Телефон:</strong></td><td>${customerPhone}</td></tr>
        ${comment ? `<tr><td><strong>Комментарий:</strong></td><td>${comment}</td></tr>` : ''}
        <tr><td><strong>Дата:</strong></td><td>${new Date().toLocaleString('ru-RU')}</td></tr>
      </table>
    `
  };
  
  return transporter.sendMail(mailOptions);
}

module.exports = { sendTelegramNotification, sendEmailNotification };
