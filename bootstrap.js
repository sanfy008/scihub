var ZoteroScihub;

function log(msg) {
    Zotero.debug("Zotero Scihub: " + msg);
}

function install() {
    log("Installed 2.0.0");
}

async function startup({ id, version, rootURI }) {
    log("Starting 2.0.0");

    // Register preference pane
    Zotero.PreferencePanes.register({
        pluginID: 'zotero-scihub@ethanwillis.github.io',
        src: rootURI + 'chrome/content/preferences.xhtml',
        scripts: [rootURI + 'chrome/content/preferences.js']
    });

    // Load main plugin script
    Services.scriptloader.loadSubScript(rootURI + 'chrome/content/scihub.js');

    // Initialize plugin
    ZoteroScihub.init({ id, version, rootURI });
    ZoteroScihub.addToAllWindows();
}

function onMainWindowLoad({ window }) {
    ZoteroScihub.addToWindow(window);
}

function onMainWindowUnload({ window }) {
    ZoteroScihub.removeFromWindow(window);
}

function shutdown() {
    log("Shutting down 2.0.0");
    ZoteroScihub.removeFromAllWindows();
    ZoteroScihub.unload();
    ZoteroScihub = undefined;
}

function uninstall() {
    log("Uninstalled 2.0.0");
}
