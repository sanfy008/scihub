// Preferences initialization for Zotero Scihub

function initPreferences() {
    // Get preference elements
    const automaticPdfDownloadCheckbox = document.getElementById('id-zoteroscihub-automatic-pdf-download');
    const sciHubUrlInput = document.getElementById('id-zoteroscihub-scihub-url');

    // Load current values
    let autoDownload = Zotero.Prefs.get('zoteroscihub.automatic_pdf_download');
    if (autoDownload === undefined) {
        autoDownload = true;
    }
    automaticPdfDownloadCheckbox.checked = autoDownload;

    let scihubUrl = Zotero.Prefs.get('zoteroscihub.scihub_url');
    if (scihubUrl === undefined) {
        scihubUrl = 'https://sci-hub.su/';
    }
    sciHubUrlInput.value = scihubUrl;

    // Add change listeners
    automaticPdfDownloadCheckbox.addEventListener('change', function () {
        Zotero.Prefs.set('zoteroscihub.automatic_pdf_download', this.checked);
    });

    sciHubUrlInput.addEventListener('change', function () {
        let url = this.value.trim();
        // Ensure URL ends with /
        if (url && !url.endsWith('/')) {
            url += '/';
            this.value = url;
        }
        Zotero.Prefs.set('zoteroscihub.scihub_url', url);
    });
}

// Initialize on load
if (document.readyState === 'complete') {
    initPreferences();
} else {
    document.addEventListener('DOMContentLoaded', initPreferences);
}
