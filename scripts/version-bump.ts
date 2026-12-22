import fs from 'node:fs';
import path from 'node:path';
import { version } from '../package.json';

const CONSTANTS = {
  MANIFEST_PATH: path.join(import.meta.dirname, '..', 'src', 'manifest.json'),
  JSON_INDENT: 2,
  NEWLINE: '\n',
  ENCODING: 'utf8',
} as const;

const MESSAGES = {
  SUCCESS: (newVersion: string) => `✅ Updated manifest.json to version ${newVersion}`,
} as const;

interface Manifest {
  version: string;
  [key: string]: unknown;
}

function syncManifestVersion(): void {
  const manifest = JSON.parse(
    fs.readFileSync(CONSTANTS.MANIFEST_PATH, CONSTANTS.ENCODING)
  ) as Manifest;
  manifest.version = version;

  const manifestJson = JSON.stringify(manifest, null, CONSTANTS.JSON_INDENT) + CONSTANTS.NEWLINE;
  fs.writeFileSync(CONSTANTS.MANIFEST_PATH, manifestJson);
  console.log(MESSAGES.SUCCESS(version));
}

syncManifestVersion();
