const os = require('os');

const GROUP = 'ББМО-01-23';

function maskMac(mac) {
  if (!mac || mac === '00:00:00:00:00:00') return mac;
  const parts = mac.split(':');
  if (parts.length !== 6) return mac;
  return `${parts[0]}:${parts[1]}:${parts[2]}:**:**:**`;
}

function isInternal(name, iface) {
  return iface.internal || name.toLowerCase().includes('loopback');
}

function main() {
  const interfaces = os.networkInterfaces();
  const names = Object.keys(interfaces);

  console.log('=== Сетевые интерфейсы ===');

  let mainInterface = null;

  names.forEach((name) => {
    console.log(`Интерфейс: ${name}`);
    const list = interfaces[name] || [];

    list.forEach((iface) => {
      const family = iface.family;
      console.log(`  ${family}:        ${iface.address}`);
      if (family === 'IPv4' || family === 4) {
        console.log(`  MAC:         ${maskMac(iface.mac)}`);
        console.log(`  Внутренний:  ${iface.internal ? 'да' : 'нет'}`);
        if (!mainInterface && !isInternal(name, iface)) {
          mainInterface = { name, address: iface.address };
        }
      }
    });

    console.log();
  });

  console.log(`Всего интерфейсов:        ${names.length}`);
  if (mainInterface) {
    console.log(`Основной интерфейс:       ${mainInterface.name} (${mainInterface.address})`);
  } else {
    console.log('Основной интерфейс:       не найден');
  }

  console.log();
  console.log('=== Информация о пользователе ===');

  let user;
  try {
    user = os.userInfo();
  } catch (err) {
    console.log('Не удалось получить информацию о пользователе:', err.message);
    return;
  }

  console.log(`Имя пользователя:         ${user.username}`);
  console.log(`UID:                      ${user.uid}`);
  console.log(`GID:                      ${user.gid}`);
  console.log(`Домашняя директория:      ${user.homedir}`);
  console.log(`Оболочка по умолчанию:    ${user.shell || 'недоступно'}`);
  console.log();

  console.log(`Группа:                   ${GROUP}`);

  const isRoot = user.uid === 0 || user.username === 'root';
  console.log(`Проверка root:            ${isRoot ? 'да (внимание!)' : 'нет'}`);
}

main();
