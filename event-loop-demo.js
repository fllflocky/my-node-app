setTimeout(() => {
  console.log('1. setTimeout');
}, 0);

setTimeout(() => {
  console.log('2. setTimeout');
});

process.nextTick(() => {
  console.log('3. process.nextTick');
});

Promise.resolve().then(() => {
  console.log('4. Promise.then');
});

console.log('5. Синхронный код');

/*
Объяснение порядка вывода:
1) "5. Синхронный код" — выполняется первым, так как стек вызовов пустеет только после выполнения всего синхронного кода.
2) "3. process.nextTick" — очередь nextTick имеет наивысший приоритет и обрабатывается сразу после синхронного кода, до микрозадач Promise.
3) "4. Promise.then" — микрозадачи (Promise) обрабатываются после nextTick.
4) "1. setTimeout" и "2. setTimeout" — попадают в фазу timers, которая выполняется после микро- и nextTick-очередей. Порядок между ними — по времени регистрации.
*/
