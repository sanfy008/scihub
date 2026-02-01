// Zotero Scihub Plugin - Bootstrap Script with Enhanced Diagnostics

var ZoteroScihub;

function showAlert(msg) {
    try {
        Services.prompt.alert(null, "Sci-Hub Debug", msg);
    } catch (e) { }
}

function install(data, reason) { }

function startup({ id, version, resourceURI, rootURI }, reason) {
    showAlert("Step 1: Startup called\nrootURI: " + rootURI);

    // Build script URL
    var scriptPath = rootURI + 'chrome/content/scihub.js';
    showAlert("Step 1.5: Script path: " + scriptPath);

    // Load main plugin script with more detailed error handling
    try {
        // Try loading into a scope object
        var scope = {};
        Services.scriptloader.loadSubScript(scriptPath, scope);

        // Check if ZoteroScihub was defined in scope
        if (scope.ZoteroScihub) {
            ZoteroScihub = scope.ZoteroScihub;
            showAlert("Step 2: Script loaded (from scope)");
        } else {
            showAlert("Step 2: Script loaded but ZoteroScihub not in scope.\nScope keys: " + Object.keys(scope).join(", "));
        }
    } catch (e) {
        var errMsg = "Error type: " + (e ? e.constructor.name : 'null') +
            "\nMessage: " + (e && e.message ? e.message : String(e)) +
            "\nName: " + (e && e.name ? e.name : 'unknown') +
            "\nFile: " + (e && e.fileName ? e.fileName : 'unknown') +
            "\nLine: " + (e && e.lineNumber ? e.lineNumber : 'unknown');
        showAlert("Step 2 FAILED:\n" + errMsg);
        return;
    }

    // Check if ZoteroScihub exists globally (in case it was defined globally)
    if (typeof ZoteroScihub === 'undefined') {
        showAlert("Step 3: ZoteroScihub still undefined, checking global...");
        // It might be on the global object
        return;
    }
    showAlert("Step 3: ZoteroScihub exists, type: " + typeof ZoteroScihub);

    // Initialize plugin
    try {
        ZoteroScihub.init({ id, version, rootURI });
        showAlert("Step 4: Plugin initialized");
    } catch (e) {
        showAlert("Step 4 FAILED: " + (e && e.message ? e.message : String(e)));
        return;
    }

    // Add to windows
    try {
        ZoteroScihub.addToAllWindows();
        showAlert("Step 5: Added to windows - COMPLETE!");
    } catch (e) {
        showAlert("Step 5 FAILED: " + (e && e.message ? e.message : String(e)));
    }
}

function onMainWindowLoad({ window }, reason) {
    if (ZoteroScihub) {
        try {
            ZoteroScihub.addToWindow(window);
        } catch (e) { }
    }
}

function onMainWindowUnload({ window }, reason) {
    if (ZoteroScihub) {
        try {
            ZoteroScihub.removeFromWindow(window);
        } catch (e) { }
    }
}

function shutdown({ id, version, resourceURI, rootURI }, reason) {
    if (ZoteroScihub) {
        try {
            ZoteroScihub.removeFromAllWindows();
            ZoteroScihub.unload();
        } catch (e) { }
    }
    ZoteroScihub = undefined;
}

function uninstall(data, reason) { }
