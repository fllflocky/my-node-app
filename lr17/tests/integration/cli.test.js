const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const CLI = path.join(__dirname, '..', '..', 'bin', 'cli.js');

function run(args) {
  return spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    timeout: 10000
  });
}

describe('CLI', () => {
  test('--help выводит справку', () => {
    const result = run(['--help']);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain('init');
    expect(result.stdout).toContain('build');
    expect(result.stdout).toContain('deploy');
  });

  test('--version выводит версию', () => {
    const result = run(['--version']);

    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toBe('1.0.0');
  });

  test('неизвестная команда возвращает код 1', () => {
    const result = run(['unknown']);

    expect(result.status).toBe(1);
  });

  test('build --dry-run не падает при наличии конфига', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lr17-'));
    const configPath = path.join(dir, 'config.json');
    fs.writeFileSync(configPath, JSON.stringify({ name: 'test-app' }), 'utf8');

    const result = run(['build', '--config', configPath, '--dry-run']);

    expect(result.status).toBe(0);
    expect(result.stderr).toContain('dry-run');

    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('build без конфига возвращает код 1', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lr17-'));
    const configPath = path.join(dir, 'missing.json');

    const result = run(['build', '--config', configPath]);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('не найден');

    fs.rmSync(dir, { recursive: true, force: true });
  });

  test('init с флагами работает без диалога', () => {
    const result = run(['init', '--name', 'my-app', '--type', 'cli', '--no-interactive']);

    expect(result.status).toBe(0);
    expect(result.stderr).toContain('Проект "my-app" создан');
  });
});
