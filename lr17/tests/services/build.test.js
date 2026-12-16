const { buildProject } = require('../../services/project');

describe('buildProject', () => {
  test('dry-run не создаёт артефакт', () => {
    const result = buildProject({ config: { name: 'my-app' }, dryRun: true });

    expect(result.dryRun).toBe(true);
    expect(result.artifact).toBe('dist/my-app.js');
    expect(result.steps[0]).toContain('dry-run');
  });

  test('обычная сборка возвращает артефакт и время', () => {
    const result = buildProject({ config: { name: 'test-app' } });

    expect(result.dryRun).toBe(false);
    expect(result.artifact).toBe('dist/test-app.js');
    expect(result.duration).toBe('2.3s');
  });
});
