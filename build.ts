import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { version } from './package.json';

const CONSTANTS = {
  DIST_DIR: path.join(import.meta.dirname, 'dist'),
  SRC_DIR: path.join(import.meta.dirname, 'src'),
  MANIFEST_FILENAME: 'manifest.json',
  MANIFEST_VERSION: 3,
  STATIC_FILENAMES: ['popup.html', 'popup.css', 'content.css'],
  ENTRY_FILENAMES: ['content.ts', 'popup.ts'],
  TS_EXTENSION: '.ts',
  ICONS_DIR_NAME: 'icons',
  ICON_SIZES: [16, 32, 48, 128],
  ICON_FILENAME_PATTERN: (size: number) => `icon${size}.png`,
  ARG_PROD: '--prod',
  ARG_WATCH: '--watch',
  CHROME_TARGET: 'chrome120',
  BUILD_FORMAT: 'iife',
  LOG_LEVEL: 'info',
  JSON_INDENT: 2,
  ENCODING: 'utf8',
  WATCH_DEBOUNCE_MS: 100,
  EXIT_CODE_ERROR: 1,
} as const;

const MESSAGES = {
  STATIC_FILES_COPIED: '✓ Static files copied',
  STATIC_COPY_FAILED: 'Copying static files failed:',
  WATCHING: '👀 Watching for changes...',
  BUILD_COMPLETE: (mode: string) => `✓ Build complete (${mode})`,
  BUILD_FAILED: 'Build failed:',
  MANIFEST_INVALID: 'Invalid manifest:',
} as const;

interface Manifest {
  version: string;
  manifest_version: number;
  name: string;
  [key: string]: unknown;
}

interface BuildArgs {
  isProd: boolean;
  isWatch: boolean;
}

function parseArgs(): BuildArgs {
  return {
    isProd: process.argv.includes(CONSTANTS.ARG_PROD),
    isWatch: process.argv.includes(CONSTANTS.ARG_WATCH),
  };
}

function cleanDistDirectory(): void {
  fs.rmSync(CONSTANTS.DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(CONSTANTS.DIST_DIR, { recursive: true });
}

function validateManifest(manifest: Manifest): void {
  if (manifest.manifest_version !== CONSTANTS.MANIFEST_VERSION) {
    throw new Error(
      `${MESSAGES.MANIFEST_INVALID} manifest_version must be ${CONSTANTS.MANIFEST_VERSION}`
    );
  }
  if (!manifest.name) {
    throw new Error(`${MESSAGES.MANIFEST_INVALID} name is required`);
  }
  if (!manifest.version) {
    throw new Error(`${MESSAGES.MANIFEST_INVALID} version is required`);
  }
}

function copyManifestWithVersion(): void {
  const manifestPath = path.join(CONSTANTS.SRC_DIR, CONSTANTS.MANIFEST_FILENAME);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, CONSTANTS.ENCODING)) as Manifest;

  validateManifest(manifest);
  manifest.version = version;

  const distManifestPath = path.join(CONSTANTS.DIST_DIR, CONSTANTS.MANIFEST_FILENAME);
  fs.writeFileSync(distManifestPath, JSON.stringify(manifest, null, CONSTANTS.JSON_INDENT));
}

function copyToDist(relativePath: string): void {
  fs.copyFileSync(
    path.join(CONSTANTS.SRC_DIR, relativePath),
    path.join(CONSTANTS.DIST_DIR, relativePath)
  );
}

function copyIcons(): void {
  fs.mkdirSync(path.join(CONSTANTS.DIST_DIR, CONSTANTS.ICONS_DIR_NAME), { recursive: true });
  CONSTANTS.ICON_SIZES.forEach((size) => {
    copyToDist(path.join(CONSTANTS.ICONS_DIR_NAME, CONSTANTS.ICON_FILENAME_PATTERN(size)));
  });
}

function copyStaticFiles(): void {
  copyManifestWithVersion();
  CONSTANTS.STATIC_FILENAMES.forEach(copyToDist);
  copyIcons();
  console.log(MESSAGES.STATIC_FILES_COPIED);
}

// esbuild only watches the files it bundles, so static files need their own watcher.
function watchStaticFiles(): void {
  let timer: NodeJS.Timeout | undefined;

  fs.watch(CONSTANTS.SRC_DIR, { recursive: true }, (_event, filename) => {
    if (filename?.endsWith(CONSTANTS.TS_EXTENSION)) {
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        copyStaticFiles();
      } catch (error) {
        console.error(MESSAGES.STATIC_COPY_FAILED, error);
      }
    }, CONSTANTS.WATCH_DEBOUNCE_MS);
  });
}

function createBuildConfig(args: BuildArgs): esbuild.BuildOptions {
  return {
    entryPoints: CONSTANTS.ENTRY_FILENAMES.map((filename) =>
      path.join(CONSTANTS.SRC_DIR, filename)
    ),
    bundle: true,
    outdir: CONSTANTS.DIST_DIR,
    minify: args.isProd,
    sourcemap: !args.isProd,
    target: [CONSTANTS.CHROME_TARGET],
    format: CONSTANTS.BUILD_FORMAT,
    logLevel: CONSTANTS.LOG_LEVEL,
    drop: args.isProd ? ['console', 'debugger'] : [],
    legalComments: args.isProd ? 'none' : 'eof',
  };
}

async function runBuild(config: esbuild.BuildOptions, args: BuildArgs): Promise<void> {
  if (args.isWatch) {
    const context = await esbuild.context(config);
    await context.watch();
    watchStaticFiles();
    console.log(MESSAGES.WATCHING);
  } else {
    await esbuild.build(config);
    const mode = args.isProd ? 'production' : 'development';
    console.log(MESSAGES.BUILD_COMPLETE(mode));
  }
}

async function build(): Promise<void> {
  try {
    const args = parseArgs();
    cleanDistDirectory();
    copyStaticFiles();
    await runBuild(createBuildConfig(args), args);
  } catch (error) {
    console.error(MESSAGES.BUILD_FAILED, error);
    process.exit(CONSTANTS.EXIT_CODE_ERROR);
  }
}

await build();
