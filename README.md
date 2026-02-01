# Zotero Sci-Hub

[![Zotero 7/8 Compatible](https://img.shields.io/badge/Zotero-7.0%20%7C%208.0-green)](https://www.zotero.org/)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL%203.0-blue.svg)](LICENSE)

This is an add-on for [Zotero](https://www.zotero.org/) that enables automatic download of PDFs for items with a DOI from Sci-Hub.

> **🎉 Version 2.0.0** - Now compatible with Zotero 7.0 and 8.0!

## Features

- 📄 **One-click PDF Download**: Right-click any item with a DOI to download its PDF from Sci-Hub
- 📚 **Batch Download**: Download PDFs for entire collections or your whole library
- ⚡ **Automatic Download**: Optionally auto-download PDFs when new items are added
- 🔧 **Configurable Mirror**: Change Sci-Hub URL in preferences if your region blocks the default

## Installation

### Quick Install

1. Download the latest `.xpi` file from the [Releases Page](https://github.com/sanfy008/scihub/releases)
   > **Note**: If using Firefox as your browser, right-click the xpi and select "Save As..."
2. In Zotero, click **Tools** → **Add-ons**
3. Click the gear icon → **Install Add-on From File**
4. Select the downloaded `.xpi` file
5. Restart Zotero when prompted

### Compatibility

| Zotero Version | Plugin Version |
|----------------|----------------|
| Zotero 7.0+    | v2.0.0+        |
| Zotero 6.x     | v1.4.4 (legacy)|

## Usage

### Download PDF for Selected Items

1. Select one or more items in your Zotero library
2. Right-click and choose **"Update Scihub PDF"**
3. PDFs will be downloaded and attached to your items

### Download PDFs for a Collection

1. Right-click on a collection
2. Choose **"Update Collection Scihub PDFs"**

### Download All PDFs

1. Go to **Tools** menu
2. Click **"Update All Scihub PDFs"**

### Configuration

Go to **Edit** → **Preferences** → **Zotero Scihub** to configure:

- **Automatic PDF Download**: Enable/disable auto-download when items are added
- **Sci-Hub URL**: Change the Sci-Hub mirror if needed. Latest working mirrors (2026):
  - `https://sci-hub.su/` (default)
  - `https://sci-hub.se/`
  - `https://sci-hub.st/`
  - `https://sci-hub.ru/`
  - `https://sci-hub.ee/`

## Troubleshooting

### DNS Issues

If Sci-Hub is blocked in your region, you can configure DNS-over-HTTPS in Zotero:

1. Go to **Preferences** → **Advanced** → **Config Editor**
2. Set `network.trr.mode` to `2` or `3` (enables DNS-over-HTTPS)
3. Set `network.trr.uri` to `https://cloudflare-dns.com/dns-query`
4. Set `network.trr.bootstrapAddress` to `1.1.1.1`
5. Restart Zotero

### Captcha Issues

If you encounter Captcha requests:
1. The plugin will alert you and open the Sci-Hub page in your browser
2. Solve the Captcha manually
3. Return to Zotero and try again

## Building from Source

### Prerequisites

- [Node.js](https://nodejs.org/) (v16+)

### Build Steps

```bash
# Clone the repository
git clone https://github.com/sanfy008/scihub.git
cd scihub

# Build the plugin
npm run build

# Create XPI package (Windows PowerShell)
Compress-Archive -Path "build\*" -DestinationPath "zotero-scihub.zip" -Force
Rename-Item "zotero-scihub.zip" "zotero-scihub.xpi" -Force

# Or on Linux/macOS
cd build && zip -r ../zotero-scihub.xpi * && cd ..
```

## Project Structure

```
zotero-scihub/
├── manifest.json           # Plugin manifest (Zotero 7/8)
├── bootstrap.js            # Plugin lifecycle hooks
├── chrome/
│   ├── content/
│   │   ├── scihub.js       # Main plugin logic
│   │   ├── preferences.xhtml
│   │   └── preferences.js
│   ├── locale/
│   │   └── en-US/
│   │       └── zotero-scihub.ftl
│   └── skin/
│       └── default/
│           └── sci-hub-logo.svg
└── build/                  # Build output directory
```

## Changelog

### v2.0.0 (2026-02-01)
- 🎉 **Major Update**: Full compatibility with Zotero 7.0 and 8.0
- Converted from XUL overlay to bootstrapped plugin architecture
- Replaced DTD localization with Fluent (FTL) format
- Modernized preference pane

### v1.4.4
- Last version supporting Zotero 6.x
- Various bug fixes and improvements

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Disclaimer

⚠️ **Use this code at your own peril. No warranties are provided. Keep the laws of your locality in mind!**

## License

This project is licensed under the GPL-3.0 License - see the [LICENSE](LICENSE) file for details.

---

**Forked from [ethanwillis/zotero-scihub](https://github.com/ethanwillis/zotero-scihub)** - Updated for Zotero 8.0 compatibility
