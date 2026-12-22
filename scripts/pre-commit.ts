import { execSync } from 'node:child_process';

const CONSTANTS = {
  // Changes to only these files do not trigger a version bump.
  EXCLUDED_FILES: ['package.json', 'src/manifest.json', 'bun.lock'],
  // bun.lock does not record the project version, so a bump never changes it.
  VERSION_FILES: ['package.json', 'src/manifest.json'],
  ENCODING: 'utf8',
  EXIT_CODE_ERROR: 1,
} as const;

const COMMANDS = {
  STAGED_FILES: 'git diff --cached --name-only --diff-filter=ACM',
  LINT: 'bun run lint',
  FORMAT_CHECK: 'bun run format:check',
  TYPECHECK: 'bun run typecheck',
  TEST: 'bun run test',
  BUMP_PATCH: 'bun run version:patch',
  STAGE_VERSION_FILES: `git add ${CONSTANTS.VERSION_FILES.join(' ')}`,
} as const;

const MESSAGES = {
  LINTING: '🔍 Running lint...',
  FORMATTING: '✨ Running format check...',
  TYPECHECKING: '🔎 Running type check...',
  TESTING: '🧪 Running tests...',
  BUMPING: '📦 Changes detected, bumping patch version...',
  SUCCESS: '✅ Version bumped and added to commit',
  NO_CHANGES: '⏭️  No changes detected (version files only), skipping version bump',
  LINT_FAILED: '❌ Lint failed. Fix errors before committing.',
  FORMAT_FAILED: '❌ Format check failed. Run "bun run format" to fix.',
  TYPECHECK_FAILED: '❌ Type check failed. Fix errors before committing.',
  TEST_FAILED: '❌ Tests failed. Fix them before committing.',
} as const;

function getStagedFiles(): string[] {
  try {
    const output = execSync(COMMANDS.STAGED_FILES, { encoding: CONSTANTS.ENCODING });
    return output.trim().split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

function hasNonVersionChanges(stagedFiles: string[]): boolean {
  const excludedFiles: readonly string[] = CONSTANTS.EXCLUDED_FILES;
  return stagedFiles.some((file) => !excludedFiles.includes(file));
}

function runCheck(command: string, startMessage: string, failureMessage: string): void {
  console.log(startMessage);
  try {
    execSync(command, { stdio: 'inherit' });
  } catch {
    console.error(failureMessage);
    process.exit(CONSTANTS.EXIT_CODE_ERROR);
  }
}

function bumpVersion(): void {
  console.log(MESSAGES.BUMPING);
  execSync(COMMANDS.BUMP_PATCH, { stdio: 'inherit' });
  execSync(COMMANDS.STAGE_VERSION_FILES, { stdio: 'inherit' });
  console.log(MESSAGES.SUCCESS);
}

function preCommitHook(): void {
  const stagedFiles = getStagedFiles();

  if (stagedFiles.length === 0) {
    return;
  }

  if (!hasNonVersionChanges(stagedFiles)) {
    console.log(MESSAGES.NO_CHANGES);
    return;
  }

  runCheck(COMMANDS.LINT, MESSAGES.LINTING, MESSAGES.LINT_FAILED);
  runCheck(COMMANDS.FORMAT_CHECK, MESSAGES.FORMATTING, MESSAGES.FORMAT_FAILED);
  runCheck(COMMANDS.TYPECHECK, MESSAGES.TYPECHECKING, MESSAGES.TYPECHECK_FAILED);
  runCheck(COMMANDS.TEST, MESSAGES.TESTING, MESSAGES.TEST_FAILED);
  bumpVersion();
}

preCommitHook();
