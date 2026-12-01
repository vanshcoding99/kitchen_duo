const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DEFAULT_TEST_REPORT = path.join(ROOT, 'reports', 'test-results.json');
const DEFAULT_COVERAGE_SUMMARY = path.join(ROOT, 'coverage', 'coverage-summary.json');

function readJson(file, description) {
  if (!fs.existsSync(file)) {
    throw new Error(`No ${description} found at ${file}. Run the test stage first.`);
  }
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function currentCommit() {
  if (process.env.GITHUB_SHA) {
    return process.env.GITHUB_SHA.slice(0, 7);
  }
  try {
    return execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim();
  } catch {
    return 'unknown';
  }
}

function main(testReportPath = DEFAULT_TEST_REPORT, coverageSummaryPath = DEFAULT_COVERAGE_SUMMARY) {
  console.log('== DEPLOY STAGE (simulated) ==');

  const results = readJson(testReportPath, 'test report');
  if (!results.success || results.numFailedTests > 0) {
    console.error(`Deployment blocked: ${results.numFailedTests} test(s) failed.`);
    process.exit(1);
  }
  const coverage = readJson(coverageSummaryPath, 'coverage summary').total;

  console.log(`  Commit:      ${currentCommit()}`);
  console.log(`  Tests:       ${results.numPassedTests}/${results.numTotalTests} passed in ${results.numTotalTestSuites} suites`);
  console.log(`  Coverage:    ${coverage.lines.pct}% lines, ${coverage.branches.pct}% branches`);
  console.log('  [1/4] Would install production dependencies: npm ci --omit=dev');
  console.log('  [2/4] Would apply database schema: db/schema.sql (CREATE TABLE IF NOT EXISTS)');
  console.log('  [3/4] Would restart the web service on Render with the new build');
  console.log('  [4/4] Would check GET /health and GET /health/db on the live URL');
  console.log('Application would be deployed here. All tests passed.');
}

const [testReportArg, coverageSummaryArg] = process.argv.slice(2);
main(testReportArg, coverageSummaryArg);
