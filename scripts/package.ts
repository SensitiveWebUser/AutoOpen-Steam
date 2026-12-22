import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { version } from '../package.json';

const CONSTANTS = {
  DIST_DIR: path.join(import.meta.dirname, '..', 'dist'),
  RELEASE_DIR: path.join(import.meta.dirname, '..', 'releases'),
  ZIP_FILENAME: `autoopen-steam-v${version}.zip`,
  BYTES_PER_MB: 1024 * 1024,
  DECIMAL_PLACES: 2,
  PLATFORM_WINDOWS: 'win32',
  EXIT_CODE_ERROR: 1,
} as const;

const MESSAGES = {
  ERROR_DIST_NOT_FOUND: '❌ dist folder not found. Run "bun run build:prod" first.',
  PACKAGING: `📦 Packaging extension v${version}...`,
  SUCCESS: `✅ Package created: ${CONSTANTS.ZIP_FILENAME}`,
  SIZE: (sizeMB: string) => `📊 Size: ${sizeMB} MB`,
  LOCATION: (zipPath: string) => `📁 Location: ${zipPath}`,
  ERROR_PACKAGING: (message: string) => `❌ Packaging failed: ${message}`,
} as const;

function createZip(zipPath: string): void {
  if (process.platform === CONSTANTS.PLATFORM_WINDOWS) {
    const psCommand = `Compress-Archive -Path "${CONSTANTS.DIST_DIR}\\*" -DestinationPath "${zipPath}" -Force`;
    execSync(`powershell -Command "${psCommand}"`, { stdio: 'inherit' });
  } else {
    execSync(`zip -r "${zipPath}" .`, { cwd: CONSTANTS.DIST_DIR, stdio: 'inherit' });
  }
}

function getSizeInMB(filePath: string): string {
  return (fs.statSync(filePath).size / CONSTANTS.BYTES_PER_MB).toFixed(CONSTANTS.DECIMAL_PLACES);
}

function packageExtension(): void {
  if (!fs.existsSync(CONSTANTS.DIST_DIR)) {
    console.error(MESSAGES.ERROR_DIST_NOT_FOUND);
    process.exit(CONSTANTS.EXIT_CODE_ERROR);
  }

  const zipPath = path.join(CONSTANTS.RELEASE_DIR, CONSTANTS.ZIP_FILENAME);
  console.log(MESSAGES.PACKAGING);

  try {
    fs.mkdirSync(CONSTANTS.RELEASE_DIR, { recursive: true });
    // zip updates an existing archive in place, which would keep stale files.
    fs.rmSync(zipPath, { force: true });
    createZip(zipPath);

    console.log(MESSAGES.SUCCESS);
    console.log(MESSAGES.SIZE(getSizeInMB(zipPath)));
    console.log(MESSAGES.LOCATION(zipPath));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(MESSAGES.ERROR_PACKAGING(message));
    process.exit(CONSTANTS.EXIT_CODE_ERROR);
  }
}

packageExtension();
