#!/usr/bin/env node

const CLI = 'my-cli';
const GROUP = 'ББМО-01-23';
const STUDENT = 'Шингель Милана';

function printHelp() {
  console.log(`Использование: ${CLI} <команда> [аргументы]`);
  console.log('Доступные команды:');
  console.log('  greet <имя>    - поприветствовать пользователя');
  console.log('  info           - вывести информацию о группе');
  console.log('  --help         - показать эту справку');
}

function fail(message) {
  console.error(`Ошибка: ${message}`);
  console.error(`Для справки используйте: ${CLI} --help`);
  process.exitCode = 1;
}

function main() {
  const [command, ...args] = process.argv.slice(2);

  if (!command || command === '--help' || command === '-h') {
    printHelp();
    return;
  }

  if (command === 'greet') {
    const name = args.join(' ').trim();
    if (!name) {
      fail('не указано имя для команды greet');
      return;
    }
    console.log(`Привет, ${name}! Добро пожаловать в CLI-приложение группы ${GROUP}.`);
    return;
  }

  if (command === 'info') {
    console.log(`Группа: ${GROUP}`);
    console.log(`Студент: ${STUDENT}`);
    console.log('Лабораторная работа: №17');
    console.log(`Дата: ${new Date().toLocaleDateString('ru-RU')}`);
    return;
  }

  fail(`неизвестная команда "${command}"`);
}

main();
