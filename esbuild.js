const path = require('path')
const fs = require('fs')

// Build for Zotero 7/8 - just copy files to build directory
async function build() {
  // Ensure build directories exist
  const buildDir = path.join(__dirname, 'build')
  const chromeContentDir = path.join(buildDir, 'chrome', 'content')
  const chromeLocaleDir = path.join(buildDir, 'chrome', 'locale', 'en-US')
  const chromeSkinDir = path.join(buildDir, 'chrome', 'skin', 'default')

  fs.mkdirSync(chromeContentDir, { recursive: true })
  fs.mkdirSync(chromeLocaleDir, { recursive: true })
  fs.mkdirSync(chromeSkinDir, { recursive: true })

  // Copy static files to build directory
  console.log('Copying static files...')

  // Copy manifest.json and bootstrap.js
  fs.copyFileSync(
    path.join(__dirname, 'manifest.json'),
    path.join(buildDir, 'manifest.json')
  )
  fs.copyFileSync(
    path.join(__dirname, 'bootstrap.js'),
    path.join(buildDir, 'bootstrap.js')
  )

  // Copy chrome content files
  fs.copyFileSync(
    path.join(__dirname, 'chrome', 'content', 'scihub.js'),
    path.join(chromeContentDir, 'scihub.js')
  )
  fs.copyFileSync(
    path.join(__dirname, 'chrome', 'content', 'preferences.xhtml'),
    path.join(chromeContentDir, 'preferences.xhtml')
  )
  fs.copyFileSync(
    path.join(__dirname, 'chrome', 'content', 'preferences.js'),
    path.join(chromeContentDir, 'preferences.js')
  )

  // Copy locale files
  fs.copyFileSync(
    path.join(__dirname, 'chrome', 'locale', 'en-US', 'zotero-scihub.ftl'),
    path.join(chromeLocaleDir, 'zotero-scihub.ftl')
  )

  // Copy skin files
  fs.copyFileSync(
    path.join(__dirname, 'chrome', 'skin', 'default', 'sci-hub-logo.svg'),
    path.join(chromeSkinDir, 'sci-hub-logo.svg')
  )

  console.log('Build completed successfully!')
  console.log('Build output is in the "build" directory')
  console.log('To create XPI: cd build && zip -r ../zotero-scihub.xpi *')
}

build().catch(err => {
  console.log(err)
  process.exit(1)
})
