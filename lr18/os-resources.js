const os = require('os');

const GROUP = 'ББМО-01-23';

function gb(bytes) {
  return (bytes / 1024 / 1024 / 1024).toFixed(2);
}

function main() {
  const cpus = os.cpus();

  console.log('=== Информация о процессоре ===');
  console.log(`Количество логических ядер: ${cpus.length}`);
  console.log(`Модель процессора:          ${cpus[0] ? cpus[0].model : 'неизвестно'}`);
  console.log('Частота каждого ядра (МГц):');
  cpus.forEach((cpu, index) => {
    console.log(`  Ядро ${index + 1}: ${cpu.speed} МГц`);
  });

  const avgSpeed = cpus.length
    ? Math.round(cpus.reduce((sum, cpu) => sum + cpu.speed, 0) / cpus.length)
    : 0;
  console.log(`Средняя частота:            ${avgSpeed} МГц`);
  console.log();

  const total = os.totalmem();
  const free = os.freemem();
  const used = total - free;
  const usedPercent = ((used / total) * 100).toFixed(1);
  const freePercent = ((free / total) * 100).toFixed(1);

  console.log('=== Информация о памяти ===');
  console.log(`Общий объём:                ${gb(total)} ГБ`);
  console.log(`Свободно:                   ${gb(free)} ГБ`);
  console.log(`Использовано:               ${gb(used)} ГБ (${usedPercent}%)`);
  console.log();

  console.log('=== Средняя загрузка системы ===');
  const loadAvg = os.loadavg();
  console.log(`За 1, 5, 15 минут:          [${loadAvg.map((v) => v.toFixed(2)).join(', ')}]`);
  if (os.platform() === 'win32') {
    console.log('Примечание: на Windows os.loadavg() обычно возвращает [0, 0, 0] и недоступен.');
  }
  console.log();

  console.log(`Группа: ${GROUP}`);
  if (Number(freePercent) < 20) {
    console.log(`Предупреждение: свободной памяти меньше 20% (${freePercent}%)`);
  } else {
    console.log('Память в норме');
  }
}

main();
