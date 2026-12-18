'use strict';

function log(action, details) {
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
  console.log(`[${ts}] [MAIL] ${action}${details ? ': ' + details : ''}`);
}

async function sendMail({ to, subject, text }) {
  // Имитация отправки (в реальном проекте здесь nodemailer transport)
  log('Отправка email', `to=${to}; subject=${subject}`);
  return { accepted: [to], messageId: `mock-${Date.now()}` };
}

async function sendWelcome(to, name) {
  return sendMail({
    to,
    subject: 'Добро пожаловать в систему',
    text: `Здравствуйте, ${name}! Ваш аккаунт создан.`,
  });
}

module.exports = { sendMail, sendWelcome };
