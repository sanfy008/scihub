// Zotero Scihub Plugin - Bootstrap Script (Production Version)

var ZoteroScihub;
var _rootURI;

function install(data, reason) { }

function startup({ id, version, resourceURI, rootURI }, reason) {
    _rootURI = rootURI;

    // Load main plugin script into a scope
    var scope = {};
    Services.scriptloader.loadSubScript(rootURI + 'chrome/content/scihub.js', scope);
    ZoteroScihub = scope.ZoteroScihub;

    // Make ZoteroScihub globally accessible via Zotero object
    Zotero.Scihub = ZoteroScihub;

    // Initialize plugin
    ZoteroScihub.init({ id, version, rootURI });

    // Add to windows
    ZoteroScihub.addToAllWindows();

    // Register preference pane
    try {
        Zotero.PreferencePanes.register({
            pluginID: id,
            src: rootURI + 'chrome/content/preferences.xhtml',
            scripts: [rootURI + 'chrome/content/preferences.js']
        });
    } catch (e) {
        Zotero.debug("Zotero Scihub: failed to register prefs: " + e);
    }

    Zotero.debug("Zotero Scihub: startup complete");
}

function onMainWindowLoad({ window }, reason) {
    if (ZoteroScihub) {
        ZoteroScihub.addToWindow(window);
    }
}

function onMainWindowUnload({ window }, reason) {
    if (ZoteroScihub) {
        ZoteroScihub.removeFromWindow(window);
    }
}

function shutdown({ id, version, resourceURI, rootURI }, reason) {
    if (ZoteroScihub) {
        ZoteroScihub.removeFromAllWindows();
        ZoteroScihub.unload();
    }
    ZoteroScihub = undefined;
}

function uninstall(data, reason) { }
