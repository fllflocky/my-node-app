const EventEmitter = require('events');

const emitter = new EventEmitter();
const GROUP = 'ББМО-01-23';

console.log('=== Сравнение on и once ===');

let onCount = 0;
let onceCount = 0;

const onListener = () => {
  onCount += 1;
  console.log(`[tick #${onCount}] on-слушатель`);
};

const onceListener = () => {
  onceCount += 1;
  console.log(`[tick #1] once-слушатель`);
};

emitter.on('tick', onListener);
emitter.once('tick', onceListener);

emitter.emit('tick');
emitter.emit('tick');
emitter.emit('tick');

console.log();
console.log(`on-слушатель вызван: ${onCount} раза`);
console.log(`once-слушатель вызван: ${onceCount} раз`);

console.log('\n=== Управление подписками ===');
const manager = new EventEmitter();

function a() {}
function b() {}
function c() {}

manager.on('test', a);
manager.on('test', b);
manager.on('test', c);

console.log(`Слушателей до удаления: ${manager.listenerCount('test')}`);
manager.removeListener('test', b);
console.log(`Слушателей после удаления одного: ${manager.listenerCount('test')}`);
manager.removeAllListeners('test');
console.log(`Слушателей после removeAllListeners: ${manager.listenerCount('test')}`);

console.log('\n=== Порядок вызова ===');
const order = new EventEmitter();
order.on('demo', () => console.log(`1. Первый слушатель (группа ${GROUP})`));
order.on('demo', () => console.log('2. Второй слушатель'));
order.on('demo', () => console.log('3. Третий слушатель'));
order.emit('demo');
