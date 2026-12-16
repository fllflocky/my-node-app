const os = require('os');
const fs = require('fs');
const path = require('path');

const GROUP = 'ББМО-01-23';
const INTERVAL_MS = 2000;
const LOG_FILE = path.join(__dirname, 'monitor.log');

let warningsCount = 0;
let lastCpu = getCpuSnapshot();

function formatTime(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function formatUptime(secondsTotal) {
  const seconds = Math.floor(secondsTotal);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours} ч ${minutes} мин ${secs} сек`;
}

function gb(bytes) {
  return (bytes / 1024 / 1024 / 1024).toFixed(2);
}

function maskMac(mac) {
  if (!mac || mac === '00:00:00:00:00:00') return mac;
  const parts = mac.split(':');
  if (parts.length !== 6) return mac;
  return `${parts[0]}:${parts[1]}:${parts[2]}:**:**:**`;
}

function getMainNetwork() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      const isIpv4 = iface.family === 'IPv4' || iface.family === 4;
      if (isIpv4 && !iface.internal) {
        return { name, address: iface.address, mac: maskMac(iface.mac) };
      }
    }
  }
  return null;
}

function getCpuSnapshot() {
  return os.cpus().map((cpu) => {
    const total = Object.values(cpu.times).reduce((sum, value) => sum + value, 0);
    const idle = cpu.times.idle;
    return { total, idle };
  });
}

function calculateCpuLoad(prev, next) {
  let totalDiff = 0;
  let idleDiff = 0;

  for (let i = 0; i < prev.length; i++) {
    totalDiff += next[i].total - prev[i].total;
    idleDiff += next[i].idle - prev[i].idle;
  }

  if (totalDiff <= 0) return 0;
  const busyDiff = totalDiff - idleDiff;
  return (busyDiff / totalDiff) * 100;
}

function collectSnapshot(cpuLoad) {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const freePercent = (freeMem / totalMem) * 100;

  return {
    timestamp: formatTime(new Date()),
    group: GROUP,
    platform: os.platform(),
    hostname: os.hostname(),
    uptime: formatUptime(os.uptime()),
    cpuLoad: Number(cpuLoad.toFixed(1)),
    memory: {
      totalGb: Number(gb(totalMem)),
      freeGb: Number(gb(freeMem)),
      usedGb: Number(gb(usedMem)),
      freePercent: Number(freePercent.toFixed(1))
    },
    mainNetwork: getMainNetwork(),
    user: (() => {
      try {
        const user = os.userInfo();
        return { username: user.username, isRoot: user.uid === 0 || user.username === 'root' };
      } catch (err) {
        return { username: 'unknown', isRoot: false };
      }
    })()
  };
}

function logWarning(message) {
  const line = `[${formatTime(new Date())}] [${GROUP}] Предупреждение: ${message}\n`;
  fs.appendFileSync(LOG_FILE, line, 'utf8');
}

function printInitialSnapshot(snapshot) {
  console.log(`Мониторинг (группа ${GROUP}). Ctrl+C для выхода.`);
  console.log();
  console.log('=== Первичный слепок системы ===');
  console.log(JSON.stringify(snapshot, null, 2));
  console.log();
}

function statusText(cpu, freePercent) {
  if (cpu > 80) return '⚠⚠ критично';
  if (cpu > 50) return '⚠ предупреждение';
  return 'норма';
}

function monitorTick() {
  const nextCpu = getCpuSnapshot();
  const cpuLoad = calculateCpuLoad(lastCpu, nextCpu);
  lastCpu = nextCpu;

  const snapshot = collectSnapshot(cpuLoad);
  const freePercent = snapshot.memory.freePercent;

  const markers = [];
  if (cpuLoad > 80) {
    markers.push('⚠⚠');
    warningsCount += 1;
    logWarning(`высокая загрузка CPU: ${cpuLoad.toFixed(1)}%`);
  } else if (cpuLoad > 50) {
    markers.push('⚠');
    warningsCount += 1;
    logWarning(`повышенная загрузка CPU: ${cpuLoad.toFixed(1)}%`);
  }

  if (freePercent < 10) {
    markers.push('RAM<10%');
    warningsCount += 1;
    logWarning(`мало свободной памяти: ${freePercent.toFixed(1)}%`);
  }

  const markerText = markers.length ? `  ${markers.join(' ')}` : '';
  const line = `CPU: ${cpuLoad.toFixed(1)}% | RAM: ${(100 - freePercent).toFixed(1)}% ` +
    `(${snapshot.memory.freeGb.toFixed(2)} ГБ свободно) [${statusText(cpuLoad, freePercent)}]${markerText}`;

  process.stdout.write(`\r${line.padEnd(100)}`);
}

function main() {
  const initial = collectSnapshot(0);
  printInitialSnapshot(initial);

  // Первый замер CPU делаем через интервал (нужны два снимка)
  setTimeout(() => {
    monitorTick();
    setInterval(monitorTick, INTERVAL_MS);
  }, INTERVAL_MS);

  process.on('SIGINT', () => {
    console.log();
    console.log(`Мониторинг остановлен. Предупреждений: ${warningsCount}`);
    console.log(`Лог: ${LOG_FILE}`);
    process.exit(0);
  });
}

main();
