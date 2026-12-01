const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SCRIPT = path.join(__dirname, '..', '..', 'scripts', 'deploy-simulation.js');
const COVERAGE = { total: { lines: { pct: 99.5 }, branches: { pct: 97.1 } } };

function runWith(testReport) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-sim-'));
  const reportPath = path.join(folder, 'test-results.json');
  const coveragePath = path.join(folder, 'coverage-summary.json');
  fs.writeFileSync(reportPath, JSON.stringify(testReport));
  fs.writeFileSync(coveragePath, JSON.stringify(COVERAGE));
  return spawnSync(process.execPath, [SCRIPT, reportPath, coveragePath], { encoding: 'utf8' });
}

describe('deploy simulation script', () => {
  test('prints the deploy message when every test passed', () => {
    const run = runWith({ success: true, numFailedTests: 0, numPassedTests: 12, numTotalTests: 12, numTotalTestSuites: 3 });
    expect(run.status).toBe(0);
    expect(run.stdout).toContain('12/12 passed');
    expect(run.stdout).toContain('Application would be deployed here. All tests passed.');
  });

  test('blocks the deploy when a test failed', () => {
    const run = runWith({ success: false, numFailedTests: 1, numPassedTests: 11, numTotalTests: 12, numTotalTestSuites: 3 });
    expect(run.status).toBe(1);
    expect(run.stderr).toContain('Deployment blocked: 1 test(s) failed.');
    expect(run.stdout).not.toContain('Application would be deployed here');
  });

  test('fails when there is no test report', () => {
    const run = spawnSync(process.execPath, [SCRIPT, '/no/such/report.json'], { encoding: 'utf8' });
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain('Run the test stage first');
  });
});
