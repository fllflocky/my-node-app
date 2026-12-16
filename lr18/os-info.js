const os = require('os');

const GROUP = 'ББМО-01-23';

function formatUptime(secondsTotal) {
  const seconds = Math.floor(secondsTotal);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours} ч ${minutes} мин ${secs} сек`;
}

function platformMessage(platform) {
  if (platform === 'win32') return 'Вы работаете в Windows';
  if (platform === 'linux') return 'Вы работаете в Linux';
  if (platform === 'darwin') return 'Вы работаете в macOS';
  return 'Неизвестная платформа';
}

function main() {
  const platform = os.platform();

  console.log(`=== Информация о системе (группа ${GROUP}) ===`);
  console.log(`Платформа:      ${platform}`);
  console.log(`Тип ОС:         ${os.type()}`);
  console.log(`Архитектура:    ${os.arch()}`);
  console.log(`Версия ОС:      ${os.release()}`);
  console.log(`Имя хоста:      ${os.hostname()}`);
  console.log(`Время работы:   ${formatUptime(os.uptime())}`);
  console.log();
  console.log(platformMessage(platform));
}

main();
