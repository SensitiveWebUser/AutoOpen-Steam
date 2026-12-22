# Auto Open Steam - AI Coding Agent Instructions

## Project Overview
Chromium extension (Manifest V3) that adds "Open in Desktop App" button to Steam Workshop pages. TypeScript codebase using esbuild for bundling, Bun for package management and running scripts, automated versioning via git hooks, and GitHub Actions CI/CD.

## Architecture & Key Files

### Content Script Architecture (`src/content.ts`)
- **No Handwritten IIFE**: esbuild emits the bundle as an IIFE, so the source is plain module code
- **Initialization Guard**: `window.__autoOpenSteamInitialized` flag prevents duplicate initialization
- **MutationObserver**: Watches the DOM and re-injects the button if it or the header is removed or replaced
- **Button Placement**: First child of `.workshopItemDetailsHeader`, else before `.workshopItemTitle` (guides), else floating in the corner
- **URL Parsing**: Extracts workshop ID from `?id=` query parameter with regex validation (`/^\d+$/`); read again when the button is clicked
- **Steam Protocol**: Uses `steam://url/CommunityFilePage/{ID}` to launch desktop app
- **CONSTANTS Pattern**: All magic values extracted to top-level CONSTANTS object

### Popup Settings (`src/popup.ts`)
- **Saving**: Saves on change via `setPreference()` and shows a success or failure message
- **Version Display**: Reads from `chrome.runtime.getManifest()` for UI display
- **CONSTANTS Pattern**: DOM IDs, CSS classes and status messages defined in CONSTANTS

### Preferences & Types (`src/preferences.ts`, `src/types.ts`)
- **Storage Access**: `getPreference()`/`setPreference()`/`onPreferenceChanged()` are the only code that touches `chrome.storage.sync` (cross-device sync)
- **Fallback**: Missing or invalid values and read errors return `'ask'`
- **PreferenceOption Type**: `'always' | 'disabled' | 'ask'` shared between content and popup
- **Window Flag Type**: Declared in `src/global.d.ts`

### Build System (`build.ts`)
- **Custom esbuild Pipeline**: Direct esbuild API usage (no bundler framework)
- **Version Injection**: Reads `package.json` version and writes it to `dist/manifest.json` during build
- **Static File Copying**: Manually copies HTML, CSS, PNG icons from `src/` to `dist/`
- **TypeScript**: Build script in TypeScript, executed directly by Bun
- **Build Modes**: `--prod` (minified, no sourcemaps), `--watch` (dev mode, also re-copies static files on change), default (dev with sourcemaps)
- **Single-Purpose Functions**: Clean architecture with parseArgs(), cleanDistDirectory(), copyStaticFiles(), etc.

## Development Workflow

### Commands (use these exact commands)
```bash
bun run build          # Dev build with sourcemaps
bun run build:prod     # Production build (minified, no sourcemaps)
bun run watch          # Watch mode for development
bun run lint           # oxlint on src/, scripts/, tests/ and build.ts
bun run typecheck      # tsc --noEmit (esbuild does not type-check)
bun run test           # Tests in tests/
bun run format         # Prettier on src/ (TS, HTML, CSS), scripts/ and build.ts - excludes JSON
bun run format:check   # Check formatting without modifying files
bun run clean          # Removes dist/ directory
bun run package        # Zip dist/ to releases/autoopen-steam-v{VERSION}.zip (run build:prod first)
```

### Pre-commit Hook Workflow (Critical)
**Location**: `scripts/pre-commit.ts` (executed via husky `.husky/pre-commit`)

**Execution Order**:
1. Detects staged files via `git diff --cached --name-only --diff-filter=ACM` (deletions and renames are not counted)
2. If only `package.json`, `src/manifest.json` or `bun.lock` are staged: skips the checks and the version bump
3. Runs `bun run lint` - blocks commit if linting fails
4. Runs `bun run format:check` - blocks commit if formatting fails (it does not fix formatting)
5. Runs `bun run typecheck` - blocks commit if type checking fails
6. Runs `bun run test` - blocks commit if a test fails
7. Runs `bun run version:patch` and adds `package.json` and `src/manifest.json` to the commit

**Note**: Hook is a cross-platform TypeScript script run by Bun, not a bash script

### Version Management (Automated)
**Automatic**: Pre-commit hook bumps patch version on every commit that includes more than version files or `bun.lock`
**Manual Override**: Use these scripts for specific version bumps:
```bash
bun run version:patch  # Bug fixes (1.0.0 -> 1.0.1)
bun run version:minor  # New features (1.0.0 -> 1.1.0)
bun run version:major  # Breaking changes (1.0.0 -> 2.0.0)
```
**Note**: Version scripts update `package.json` with `bun pm version`, then `scripts/version-bump.ts` syncs `src/manifest.json`. Commit a manual bump on its own, or the hook adds a patch bump on top

### Release Process (Exact Steps)
1. Make changes and commit (pre-commit hook auto-bumps version)
2. Push to `main` branch
3. GitHub Actions automatically:
   - Runs quality checks via reusable `quality.yml` (lint, format check, type check, tests, build)
   - Packages extension as ZIP via `scripts/package.ts`
   - Creates GitHub release with ZIP attached, tagged `v{VERSION}` from `package.json`
4. **Other triggers**: Pushing a `v*` tag or running the workflow manually starts the same process; the release tag still comes from `package.json`, so a pushed tag should match it

## Code Conventions

### Clean Code Pattern (Applied Throughout)
- **CONSTANTS Objects**: All magic values (strings, numbers, selectors, messages) extracted to top-level CONSTANTS
- **Example** (`src/content.ts`): `CONSTANTS.BUTTON_CLASS`, `CONSTANTS.SELECTOR_TARGET_CONTAINER`, `CONSTANTS.STEAM_PROTOCOL_URL`
- **Single-Purpose Functions**: Each function does one thing (e.g., `getWorkshopId()`, `createButton()`, `keepButtonOnPage()`)
- **TypeScript Interfaces**: All data structures typed (`Manifest`, `StorageSchema`, `PreferenceOption`)

### VSCode Configuration
- **Settings**: `.vscode/settings.json` configures format-on-save for TS/JS/HTML/CSS only
- **JSON Files**: Format-on-save disabled for JSON to prevent manifest/package.json auto-format conflicts
- **Prettier**: Used for code formatting (TS, HTML, CSS) - JSON explicitly excluded from format scripts
- **oxlint**: Used for linting (configured in `oxlint.json`)
- **Recommended Extensions**: Prettier and oxc-vscode (see `.vscode/extensions.json`)

### TypeScript Strictness
- **tsconfig.json**: `strict` plus extra checks (`noUnusedLocals`, `noUnusedParameters`, `noImplicitReturns`, `noFallthroughCasesInSwitch`)
- **Target**: ES2023 with DOM types (esbuild separately targets Chrome 120)
- **Module**: ESNext (esbuild handles bundling)

### Linting
- **oxlint**: `correctness`, `suspicious` and `perf` categories set to error, with the `typescript`, `unicorn` and `oxc` plugins
- **No ESLint**: Project uses oxlint for speed

### Styling
- **CSS Custom Properties**: Popup colors, spacing and transitions are `:root` variables in `src/popup.css`; button colors are variables on `.autoopen-steam-btn`
- **Steam UI Matching**: Button styles in `src/content.css` mimic Steam's native blue buttons
- **CSS Injection**: Content styles injected via `content_scripts.css` in manifest

### Chrome Extension Patterns
- **Manifest V3**: Uses `chrome.storage.sync` (not localStorage), `action` (not browser_action)
- **Content Script Matches**: Only runs on `steamcommunity.com/sharedfiles/filedetails*` and `workshop/filedetails*`
- **Permissions**: Only requests `storage` permission (minimal)
- **run_at**: `document_idle` so the DOM is ready before injection

## Testing & Validation
- **Automated tests**: `tests/` bundles the real source and runs it in jsdom with a fake `chrome` API and made-up page samples
- **Manual testing**: Via "Load unpacked" in `chrome://extensions/`; the only way to check that `steam://` links open
- **CI Workflows**:
  - `quality.yml` - Reusable workflow for lint, format check, type check, tests, and build
  - `ci.yml` - Runs quality checks on pushes and PRs to main/develop
  - `release.yml` - Runs quality checks, then packages and creates GitHub release
- **All workflows**: Lint + format check + type check + tests + production build must pass
- **Test on Real Pages**: Always test on actual Steam Workshop pages (e.g., Skyrim, CS2 workshop items)

## Common Tasks

### Adding New Features
1. Implement in TypeScript (maintain strict type safety)
2. Extract all magic values to CONSTANTS object
3. Update `README.md` if user-facing
4. Run `bun run format`, `bun run typecheck` and `bun run test` before committing
5. Ensure `bun run build:prod` succeeds
6. Pre-commit hook will auto-bump version

### Modifying Build Process
- Edit `build.ts` directly (no webpack/vite config)
- Always test both dev and prod builds
- PNG icons are copied directly from `src/icons/` to `dist/icons/`
- Build script uses TypeScript with clean code patterns (CONSTANTS, single-purpose functions)

### Debugging Content Script
- Add `console.log()` statements (sourcemaps enabled in dev mode; production builds drop console calls)
- Check browser console on Steam Workshop pages
- Inspect `chrome.storage.sync` in the popup's DevTools → Application → Extension storage

### Icon Changes
- Replace PNG files in `src/icons/` (sizes: 16, 32, 48, 128)
- Icons use Steam's color scheme: `#1b2838` (dark blue), `#66c0f4` (Steam blue)
- Build process copies PNG files directly to `dist/icons/`

## Dependencies & Tools
- **Runtime**: Chrome 120+ (esbuild target and `minimum_chrome_version` in the manifest)
- **Build**: esbuild 0.28+, TypeScript 7.1+ (type checking only)
- **Scripts**: Bun 1.5+ runs the TypeScript scripts directly
- **Quality**: oxlint 1.99+, prettier 3.10+
- **Package Manager**: Bun 1.5+ (uses `bun.lock`)
- **Git Hooks**: husky 9+ (`.husky/pre-commit`)
- **Types**: `@types/chrome` for extension APIs, `@types/node` for the build scripts

## Gotchas & Edge Cases
- **Button Re-injection**: Steam item pages are server-rendered with full navigations; the MutationObserver only covers the button or header being removed or replaced
- **Item Tabs**: Discussions, comments and change notes carry the ID in the path, not in `?id=`
- **Version Sync**: `build.ts` writes the `package.json` version to `dist/manifest.json` at build time; `scripts/version-bump.ts` syncs `src/manifest.json` at version bump time
- **JSON Formatting**: JSON files excluded from format scripts to prevent manifest corruption - manual editing only
- **Pre-commit Hook**: Runs lint/format/type checks and tests BEFORE version bump - commit blocked if checks fail
- **Cross-Platform Scripts**: Scripts use `node:` APIs, which Bun supports, for Windows/Linux/Mac compatibility; `scripts/package.ts` also needs `zip` on Linux/Mac and PowerShell on Windows
