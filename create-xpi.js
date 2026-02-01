// create-xpi.js - Create XPI file using proper ZIP format
const archiver = require('archiver');
const fs = require('fs');
const path = require('path');

const buildDir = path.join(__dirname, 'build');
const outputPath = path.join(__dirname, 'zotero-scihub.xpi');

// Remove existing XPI
if (fs.existsSync(outputPath)) {
    fs.unlinkSync(outputPath);
}

// Create output stream
const output = fs.createWriteStream(outputPath);
const archive = archiver('zip', {
    zlib: { level: 9 } // Maximum compression
});

output.on('close', function () {
    console.log('XPI created successfully: ' + archive.pointer() + ' bytes');
});

archive.on('error', function (err) {
    throw err;
});

archive.pipe(output);

// Add all files from build directory
archive.directory(buildDir, false);

archive.finalize();
