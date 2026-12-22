# Auto Open Steam

[![CI](https://github.com/SensitiveWebUser/AutoOpen-Steam/actions/workflows/ci.yml/badge.svg)](https://github.com/SensitiveWebUser/AutoOpen-Steam/actions/workflows/ci.yml)
[![Release](https://github.com/SensitiveWebUser/AutoOpen-Steam/actions/workflows/release.yml/badge.svg)](https://github.com/SensitiveWebUser/AutoOpen-Steam/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Version](https://img.shields.io/github/v/release/SensitiveWebUser/AutoOpen-Steam)](https://github.com/SensitiveWebUser/AutoOpen-Steam/releases)

A lightweight Chromium extension that adds an "Open in Desktop App" button to Steam Workshop pages, allowing you to quickly open workshop items in the Steam desktop application.

## Features

- 🚀 Adds an "Open in Desktop App" button on Steam Workshop pages
- ⚙️ Global preference settings (Always open, Ask, or Disabled)
- 🎨 Styled to match Steam's native blue button from store pages
- 📦 Built with TypeScript, bundled to minified JavaScript
- ✨ Clean code with oxlint and prettier
- ♿ Keyboard support and an accessible settings popup
- 🔄 Automated versioning and GitHub Actions CI/CD
- 📦 Production-ready packaging system

## Installation

### From the Chrome Web Store (Recommended)

Install [Auto Open Steam](https://chromewebstore.google.com/detail/auto-open-steam/pbhpdfncdeokdbkkjcgfgibohfcngpcl) in Chrome, Brave, Edge or another Chromium browser.

### From Release

1. Download the latest `autoopen-steam-v*.zip` from [Releases](../../releases)
2. Extract the ZIP file
3. Open `chrome://extensions/` (or `edge://extensions/`)
4. Enable "Developer mode"
5. Click "Load unpacked"
6. Select the extracted folder

### Development

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/SensitiveWebUser/AutoOpen-Steam.git
   cd AutoOpen-Steam
   bun install
   ```

2. **Build the extension:**
   ```bash
   bun run build
   ```

3. **Load in Chrome/Edge:**
   - Open `chrome://extensions/` (or `edge://extensions/`)
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder

## Usage

1. Visit any Steam Workshop item page (e.g., `steamcommunity.com/sharedfiles/filedetails/?id=...`)
2. Look for the blue "Open in Desktop App" button
3. Click to open the workshop item in Steam desktop app
4. Configure the default behavior via the extension icon in your browser toolbar

## Configuration Options

- **Show Button (Ask Each Time)** - Shows button on every workshop item page (default)
- **Always Open in Desktop App** - Automatically opens workshop items in Steam
- **Disabled** - Extension does nothing (completely disabled)

## Development

### Prerequisites

- [Bun](https://bun.sh/) 1.5+
- `zip` for `bun run package` on Linux and macOS (Windows uses PowerShell)

### Scripts

- `bun run build` - Build development version with sourcemaps
- `bun run build:prod` - Build production version (minified)
- `bun run watch` - Watch mode for development
- `bun run lint` - Run oxlint
- `bun run typecheck` - Type-check with TypeScript
- `bun run test` - Run the tests
- `bun run format` - Format code with prettier
- `bun run format:check` - Check code formatting
- `bun run clean` - Clean dist directory
- `bun run package` - Package `dist` as a ZIP in `releases` (run `build:prod` first)

### Version Management

**Automatic versioning** via pre-commit hook:
- The hook runs lint, format and type checks and the tests, and blocks the commit if one fails
- If they pass, it bumps the patch version
- The new version is synced to `src/manifest.json`, and both version files are added to the commit
- Checks and bump are skipped if only `package.json`, `src/manifest.json` or `bun.lock` are staged, or if the commit only deletes or renames files

**Manual version control**:
```bash
bun run version:patch  # 1.0.0 -> 1.0.1 (bug fixes)
bun run version:minor  # 1.0.0 -> 1.1.0 (new features)
bun run version:major  # 1.0.0 -> 2.0.0 (breaking changes)
```

Commit a manual bump on its own. If other files are in the same commit, the hook adds a patch bump on top.

### Release Process

Version bumps happen locally, in the pre-commit hook. Releases are made by the GitHub Actions release workflow:

1. Commit your changes, with a manual version bump if you need one
2. Push to `main` or push a `v*` tag (the workflow can also be run manually)
3. The workflow runs the quality checks, builds and packages the extension, and publishes a GitHub release with the ZIP

The release is tagged `v` plus the version in `package.json`, whatever the name of the pushed tag.

### Project Structure

```
src/
├── content.ts          # Content script injected into Steam pages
├── content.css         # Styles for injected button (Steam blue theme)
├── popup.ts            # Extension popup settings UI
├── popup.html          # Popup HTML
├── popup.css           # Popup styles (with high contrast and reduced motion rules)
├── preferences.ts      # Reads and saves the preference
├── types.ts            # Shared types
├── global.d.ts         # Global type declarations
├── manifest.json       # Extension manifest (v3)
└── icons/              # Extension icons
    ├── icon16.png
    ├── icon32.png
    ├── icon48.png
    ├── icon128.png
    └── StoreIcons/     # Store images (not included in the build)

tests/                  # Automated tests

scripts/
├── package.ts          # Packaging script for distribution
├── pre-commit.ts       # Pre-commit checks and version bump
└── version-bump.ts     # Version syncing to manifest.json

.github/workflows/
├── quality.yml         # Reusable quality checks
├── ci.yml              # Continuous integration
└── release.yml         # Automated releases
```

## Technology Stack

- **TypeScript** - Type-safe JavaScript
- **esbuild** - Fast bundler and minifier
- **oxlint** - Fast linter
- **prettier** - Code formatter
- **Bun** - Package manager and script runner
- **GitHub Actions** - CI/CD automation
- **Chrome Extension Manifest V3**

## Steam Protocol

The extension uses the `steam://url/CommunityFilePage/[ID]` protocol to open workshop items in the Steam desktop application.

## Accessibility

- Semantic HTML with a labelled settings control
- Save status announced to screen readers
- Keyboard support for the button and the popup
- High contrast and reduced motion support in the popup

## Future Plans

- Support for additional Steam pages (store, community, inventory, etc.)
- i18n (internationalization) support
- Optional per-item preferences
- Keyboard shortcuts
- Steam protocol fallback messaging

## License

[MIT](LICENSE) © 2025 Auto Open Steam Contributors

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and the process for submitting pull requests.

## Support

- 🐛 [Report a Bug](https://github.com/SensitiveWebUser/AutoOpen-Steam/issues/new?labels=bug)
- 💡 [Request a Feature](https://github.com/SensitiveWebUser/AutoOpen-Steam/issues/new?labels=enhancement)
- 📖 [Documentation](https://github.com/SensitiveWebUser/AutoOpen-Steam/wiki)

## Acknowledgments

- Steam team for the amazing platform
- All contributors who help improve this extension

