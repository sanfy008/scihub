// Zotero Scihub Plugin - Main Module for Zotero 7/8
// Converted from XUL overlay architecture to bootstrapped plugin

var ZoteroScihub = {
    id: null,
    version: null,
    rootURI: null,
    initialized: false,
    observerId: null,
    addedElementIDs: [],

    // Default settings
    DEFAULT_SCIHUB_URL: 'https://sci-hub.su/',
    DEFAULT_AUTOMATIC_PDF_DOWNLOAD: true,

    // All available Sci-Hub mirrors for automatic fallback
    SCIHUB_MIRRORS: [
        'https://sci-hub.su/',
        'https://sci-hub.st/',
        'https://sci-hub.se/',
        'https://sci-hub.ru/',
        'https://sci-hub.red/',
        'https://sci-hub.box/',
        'https://sci-hub.ee/',
    ],

    init({ id, version, rootURI }) {
        if (this.initialized) return;
        this.id = id;
        this.version = version;
        this.rootURI = rootURI;

        // Register item observer for automatic PDF download
        this.observerId = Zotero.Notifier.registerObserver(
            this.itemObserver,
            ['item'],
            'Scihub'
        );

        this.initialized = true;
        this.log('Initialized');
    },

    unload() {
        if (this.observerId) {
            Zotero.Notifier.unregisterObserver(this.observerId);
            this.observerId = null;
        }
        this.initialized = false;
        this.log('Unloaded');
    },

    log(msg) {
        Zotero.debug("Zotero Scihub: " + msg);
    },

    // Item observer for automatic PDF download on item add
    itemObserver: {
        notify: async function (event, type, ids, extraData) {
            if (event === 'add' && ZoteroScihub.isAutomaticPdfDownload()) {
                const items = await Zotero.Items.getAsync(ids);
                await ZoteroScihub.updateItems(items);
            }
        }
    },

    // ==================== Window Management ====================

    addToWindow(window) {
        let doc = window.document;
        const self = this;

        // Item context menu
        let itemMenu = doc.getElementById('zotero-itemmenu');
        if (itemMenu) {
            this._boundItemMenuHandler = function (event) {
                try {
                    if (doc.getElementById('zotero-itemmenu-scihub')) return;
                    let menu = event.target;

                    let separator = doc.createXULElement('menuseparator');
                    separator.id = 'zotero-itemmenu-scihub-separator';
                    menu.appendChild(separator);

                    let menuitem = doc.createXULElement('menuitem');
                    menuitem.id = 'zotero-itemmenu-scihub';
                    menuitem.setAttribute('label', 'Update Scihub PDF');
                    menuitem.addEventListener('command', function () {
                        self.updateSelectedItems(window);
                    });
                    menu.appendChild(menuitem);
                } catch (e) {
                    Zotero.debug("Zotero Scihub: Error in item menu: " + e);
                }
            };
            itemMenu.addEventListener('popupshowing', this._boundItemMenuHandler);
        }

        // Collection context menu
        let collectionMenu = doc.getElementById('zotero-collectionmenu');
        if (collectionMenu) {
            this._boundCollectionMenuHandler = function (event) {
                try {
                    if (doc.getElementById('zotero-collectionmenu-scihub')) return;
                    let menu = event.target;

                    let separator = doc.createXULElement('menuseparator');
                    separator.id = 'zotero-collectionmenu-scihub-separator';
                    menu.appendChild(separator);

                    let menuitem = doc.createXULElement('menuitem');
                    menuitem.id = 'zotero-collectionmenu-scihub';
                    menuitem.setAttribute('label', 'Update Collection Scihub PDFs');
                    menuitem.addEventListener('command', function () {
                        self.updateSelectedCollection(window);
                    });
                    menu.appendChild(menuitem);
                } catch (e) {
                    Zotero.debug("Zotero Scihub: Error in collection menu: " + e);
                }
            };
            collectionMenu.addEventListener('popupshowing', this._boundCollectionMenuHandler);
        }

        // Tools menu
        let toolsMenu = doc.getElementById('menu_ToolsPopup');
        if (toolsMenu) {
            this._boundToolsMenuHandler = function (event) {
                try {
                    if (doc.getElementById('zotero-scihub-tools-updateall')) return;
                    let menu = event.target;

                    let separator = doc.createXULElement('menuseparator');
                    separator.id = 'zotero-scihub-tools-separator';
                    menu.appendChild(separator);

                    let menuitem = doc.createXULElement('menuitem');
                    menuitem.id = 'zotero-scihub-tools-updateall';
                    menuitem.setAttribute('label', 'Update All Scihub PDFs');
                    menuitem.addEventListener('command', function () {
                        self.updateAll();
                    });
                    menu.appendChild(menuitem);
                } catch (e) {
                    Zotero.debug("Zotero Scihub: Error in tools menu: " + e);
                }
            };
            toolsMenu.addEventListener('popupshowing', this._boundToolsMenuHandler);
        }
    },

    _addItemMenuItems(event) {
        const doc = event.target.ownerDocument;
        const menu = event.target;

        // Only add once - check if our item already exists
        if (doc.getElementById('zotero-itemmenu-scihub')) return;

        // Create separator
        let separator = doc.createXULElement('menuseparator');
        separator.id = 'zotero-itemmenu-scihub-separator';
        menu.appendChild(separator);

        // Create menu item
        let menuitem = doc.createXULElement('menuitem');
        menuitem.id = 'zotero-itemmenu-scihub';
        menuitem.classList.add('menuitem-iconic');
        menuitem.setAttribute('label', 'Update Scihub PDF');
        menuitem.setAttribute('image', this.rootURI + 'chrome/skin/default/sci-hub-logo.svg');

        const self = this;
        menuitem.addEventListener('command', function () {
            const win = doc.defaultView;
            self.updateSelectedItems(win);
        });
        menu.appendChild(menuitem);

        this.log('Added item menu items');
    },

    _addCollectionMenuItems(event) {
        const doc = event.target.ownerDocument;
        const menu = event.target;

        // Only add once
        if (doc.getElementById('zotero-collectionmenu-scihub')) return;

        // Create separator
        let separator = doc.createXULElement('menuseparator');
        separator.id = 'zotero-collectionmenu-scihub-separator';
        menu.appendChild(separator);

        // Create menu item
        let menuitem = doc.createXULElement('menuitem');
        menuitem.id = 'zotero-collectionmenu-scihub';
        menuitem.classList.add('menuitem-iconic');
        menuitem.setAttribute('label', 'Update Collection Scihub PDFs');
        menuitem.setAttribute('image', this.rootURI + 'chrome/skin/default/sci-hub-logo.svg');

        const self = this;
        menuitem.addEventListener('command', function () {
            const win = doc.defaultView;
            self.updateSelectedCollection(win);
        });
        menu.appendChild(menuitem);

        this.log('Added collection menu items');
    },

    _addToolsMenuItems(event) {
        const doc = event.target.ownerDocument;
        const menu = event.target;

        // Only add once
        if (doc.getElementById('zotero-scihub-tools-updateall')) return;

        // Create separator
        let separator = doc.createXULElement('menuseparator');
        separator.id = 'zotero-scihub-tools-separator';
        menu.appendChild(separator);

        // Create menu item
        let menuitem = doc.createXULElement('menuitem');
        menuitem.id = 'zotero-scihub-tools-updateall';
        menuitem.classList.add('menuitem-iconic');
        menuitem.setAttribute('label', 'Update All Scihub PDFs');
        menuitem.setAttribute('image', this.rootURI + 'chrome/skin/default/sci-hub-logo.svg');

        const self = this;
        menuitem.addEventListener('command', function () {
            self.updateAll();
        });
        menu.appendChild(menuitem);

        this.log('Added tools menu items');
    },

    addToAllWindows() {
        var windows = Zotero.getMainWindows();
        for (let win of windows) {
            if (!win.ZoteroPane) continue;
            this.addToWindow(win);
        }
    },

    storeAddedElement(elem) {
        if (!elem.id) {
            throw new Error("Element must have an id");
        }
        this.addedElementIDs.push(elem.id);
    },

    removeFromWindow(window) {
        var doc = window.document;

        // Remove event listeners
        let itemMenu = doc.getElementById('zotero-itemmenu');
        if (itemMenu && this._boundItemMenuHandler) {
            itemMenu.removeEventListener('popupshowing', this._boundItemMenuHandler);
        }

        let collectionMenu = doc.getElementById('zotero-collectionmenu');
        if (collectionMenu && this._boundCollectionMenuHandler) {
            collectionMenu.removeEventListener('popupshowing', this._boundCollectionMenuHandler);
        }

        let toolsMenu = doc.getElementById('menu_ToolsPopup');
        if (toolsMenu && this._boundToolsMenuHandler) {
            toolsMenu.removeEventListener('popupshowing', this._boundToolsMenuHandler);
        }

        // Remove added menu items
        const elementsToRemove = [
            'zotero-itemmenu-scihub-separator',
            'zotero-itemmenu-scihub',
            'zotero-collectionmenu-scihub-separator',
            'zotero-collectionmenu-scihub',
            'zotero-scihub-tools-separator',
            'zotero-scihub-tools-updateall'
        ];
        for (let id of elementsToRemove) {
            doc.getElementById(id)?.remove();
        }

        // Remove all other added elements
        for (let id of this.addedElementIDs) {
            doc.getElementById(id)?.remove();
        }

        // Remove Fluent localization link
        let ftlLink = doc.querySelector('[href="zotero-scihub.ftl"]');
        if (ftlLink) {
            ftlLink.remove();
        }

        this.log('Removed UI elements from window');
    },

    removeFromAllWindows() {
        var windows = Zotero.getMainWindows();
        for (let win of windows) {
            if (!win.ZoteroPane) continue;
            this.removeFromWindow(win);
        }
        this.addedElementIDs = [];
    },

    // ==================== Preference Management ====================

    getBaseScihubUrl() {
        let url = Zotero.Prefs.get('zoteroscihub.scihub_url');
        if (url === undefined) {
            Zotero.Prefs.set('zoteroscihub.scihub_url', this.DEFAULT_SCIHUB_URL);
            return this.DEFAULT_SCIHUB_URL;
        }
        return url;
    },

    isAutomaticPdfDownload() {
        let auto = Zotero.Prefs.get('zoteroscihub.automatic_pdf_download');
        if (auto === undefined) {
            Zotero.Prefs.set('zoteroscihub.automatic_pdf_download', this.DEFAULT_AUTOMATIC_PDF_DOWNLOAD);
            return this.DEFAULT_AUTOMATIC_PDF_DOWNLOAD;
        }
        return auto;
    },

    // ==================== Menu Actions ====================

    async updateSelectedItems(window) {
        this.log('Updating selected items');
        const items = window.ZoteroPane.getSelectedItems();
        await this.updateItems(items);
    },

    async updateSelectedCollection(window) {
        this.log('Updating selected collection');
        if (!window.ZoteroPane.canEdit()) {
            window.ZoteroPane.displayCannotEditLibraryMessage();
            return;
        }

        const collection = window.ZoteroPane.getSelectedCollection(false);
        if (collection) {
            const items = collection.getChildItems(false, false);
            await this.updateItems(items);
        }
    },

    async updateAll() {
        this.log('Updating all items');

        const allItems = await Zotero.Items.getAll();
        const items = allItems.filter(item => {
            const libraryId = item.getField('libraryID');
            const isProcessable = item.isRegularItem() && !item.isCollection();
            const isEditable = libraryId === null || libraryId === '' || Zotero.Libraries.isEditable(libraryId);
            return isProcessable && isEditable;
        });

        await this.updateItems(items);
    },

    // ==================== PDF Download Logic ====================

    async updateItems(items) {
        // Sequentially go through items to avoid rate-limiting
        for (const item of items) {
            // Skip items which are not processable
            if (!item.isRegularItem() || item.isCollection()) continue;

            // Skip items without DOI
            const scihubUrl = this.generateScihubItemUrl(item);
            if (!scihubUrl) {
                this.showPopup('DOI is missing', item.getField('title'), true);
                this.log(`Failed to generate URL for "${item.getField('title')}"`);
                continue;
            }

            try {
                await this.updateItem(scihubUrl, item);
            } catch (error) {
                if (error.name === 'PdfNotFoundError') {
                    this.showPopup('PDF not available', `Try again later.\n"${item.getField('title')}"`, true);
                    continue;
                } else {
                    // Break if Captcha is reached
                    alert(
                        `Captcha is required or PDF is not ready yet for "${item.getField('title')}".\n` +
                        `You will be redirected to the scihub page.\n` +
                        `Restart fetching process manually.\n` +
                        `Error message: ${error}`
                    );
                    Zotero.launchURL(scihubUrl.href);
                    break;
                }
            }
        }
    },

    async updateItem(scihubUrl, item) {
        const doi = this.getDoi(item);
        if (!doi) {
            throw new Error('No DOI available');
        }

        // Get user's preferred URL as the first to try
        const preferredUrl = this.getBaseScihubUrl();

        // Build ordered list of mirrors to try (preferred first, then others)
        const mirrorsToTry = [preferredUrl];
        for (const mirror of this.SCIHUB_MIRRORS) {
            if (mirror !== preferredUrl && !mirrorsToTry.includes(mirror)) {
                mirrorsToTry.push(mirror);
            }
        }

        this.showPopup('Fetching PDF', item.getField('title'));

        let lastError = null;

        // Try each mirror until success
        for (const mirrorUrl of mirrorsToTry) {
            try {
                this.log(`Trying mirror: ${mirrorUrl}`);
                const fullUrl = new URL(doi, mirrorUrl);

                const xhr = await Zotero.HTTP.request('GET', fullUrl.href, {
                    responseType: 'document',
                    timeout: 30000, // 30 second timeout per mirror
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 11_3_1 like Mac OS X) AppleWebKit/603.1.30 (KHTML, like Gecko) Version/10.0 Mobile/14E304 Safari/602.1'
                    }
                });

                // Check for PDF URL in response
                const rawPdfUrl = xhr.responseXML?.querySelector('#pdf')?.getAttribute('src');
                let pdfUrl = rawPdfUrl;
                if (rawPdfUrl !== undefined && (!rawPdfUrl?.startsWith('http') && !rawPdfUrl?.startsWith('//'))) {
                    pdfUrl = `${mirrorUrl}${rawPdfUrl}`;
                }
                const body = xhr.responseXML?.querySelector('body');

                if (xhr.status === 200 && pdfUrl) {
                    const httpsUrl = this.urlToHttps(pdfUrl);
                    await this.attachRemotePDFToItem(httpsUrl, item);
                    this.log(`Successfully downloaded from ${mirrorUrl}`);
                    return; // Success! Exit the function
                } else if (xhr.status === 200 && this.isPdfNotAvailable(body)) {
                    // PDF not in database - no point trying other mirrors
                    this.log(`PDF is not available in Sci-Hub database for "${doi}"`);
                    let error = new Error(`PDF not available: ${doi}`);
                    error.name = 'PdfNotFoundError';
                    throw error;
                } else {
                    // Mirror failed, try next one
                    this.log(`Mirror ${mirrorUrl} failed, trying next...`);
                    lastError = new Error(`HTTP ${xhr.status}: ${xhr.statusText}`);
                }
            } catch (error) {
                if (error.name === 'PdfNotFoundError') {
                    throw error; // Re-throw, no point trying other mirrors
                }
                this.log(`Mirror ${mirrorUrl} error: ${error.message}`);
                lastError = error;
                // Continue to next mirror
            }
        }

        // All mirrors failed
        this.log(`All mirrors failed for "${doi}"`);
        throw lastError || new Error('All Sci-Hub mirrors failed');
    },

    isPdfNotAvailable(body) {
        const innerHTML = body?.innerHTML;
        if (!innerHTML || innerHTML?.trim() === '' ||
            innerHTML?.match(/Please try to search again using DOI/im) ||
            innerHTML?.match(/статья не найдена в базе/im)) {
            return true;
        }
        return false;
    },

    // ==================== DOI Extraction ====================

    getDoi(item) {
        const doiField = item.getField('DOI');
        const doiFromExtra = this.getDoiFromExtra(item);
        const doiFromUrl = this.getDoiFromUrl(item);
        const doi = doiField || doiFromExtra || doiFromUrl;

        if (doi && (typeof doi === 'string') && doi.length > 0) {
            return doi;
        }
        return null;
    },

    getDoiFromExtra(item) {
        const extra = item.getField('extra');
        const match = extra?.match(/^DOI: (.+)$/m);
        if (match) {
            return match[1];
        }
        return null;
    },

    getDoiFromUrl(item) {
        const url = item.getField('url');
        const isDoiOrg = url?.match(/\bdoi\.org\b/i);
        if (isDoiOrg) {
            const doiPath = new URL(url).pathname;
            return decodeURIComponent(doiPath).replace(/^\//, '');
        }
        return null;
    },

    generateScihubItemUrl(item) {
        const doi = this.getDoi(item);
        if (doi) {
            const baseUrl = this.getBaseScihubUrl();
            return new URL(doi, baseUrl);
        }
        return null;
    },

    // ==================== Utility Functions ====================

    urlToHttps(url) {
        const safeUrl = new URL(url.replace(/^\/\//, 'https://'));
        safeUrl.protocol = 'https';
        return safeUrl;
    },

    extractFileNameFromUrl(url) {
        return url.pathname.split('/').pop() || null;
    },

    async attachRemotePDFToItem(pdfUrl, item) {
        const filename = this.extractFileNameFromUrl(pdfUrl);

        const importOptions = {
            libraryID: item.libraryID,
            url: pdfUrl.href,
            parentItemID: item.id,
            title: item.getField('title'),
            fileBaseName: filename,
            contentType: 'application/pdf',
            referrer: '',
            cookieSandbox: null,
        };
        this.log(`Import Options: ${JSON.stringify(importOptions, null, '\t')}`);

        const result = await Zotero.Attachments.importFromURL(importOptions);
        this.log(`Import result: ${JSON.stringify(result)}`);
    },

    showPopup(title, body, isError = false, timeout = 5) {
        const seconds = 1000;
        const pw = new Zotero.ProgressWindow();
        if (isError) {
            pw.changeHeadline('Error', 'chrome://zotero/skin/cross.png', `Sci-Hub: ${title}`);
        } else {
            pw.changeHeadline(`Sci-Hub: ${title}`);
        }
        pw.addDescription(body);
        pw.show();
        pw.startCloseTimer(timeout * seconds);
    }
};
