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
    DEFAULT_SCIHUB_URL: 'https://sci-hub.se/',
    DEFAULT_AUTOMATIC_PDF_DOWNLOAD: true,

    // All available Sci-Hub mirrors for automatic fallback
    SCIHUB_MIRRORS: [
        'https://sci-hub.se/',
        'https://sci-hub.st/',
        'https://sci-hub.ru/',
        'https://sci-hub.ee/',
        'https://sci-hub.ren/',
        'https://sci-hub.red/',
    ],

    init({ id, version, rootURI }) {
        if (this.initialized) return;
        this.id = id;
        this.version = version;
        this.rootURI = rootURI;

        // Register Sci-Hub as a PDF resolver (uses Zotero's native mechanism)
        this.registerPdfResolvers();

        // Register item observer for automatic PDF download
        this.observerId = Zotero.Notifier.registerObserver(
            this.itemObserver,
            ['item'],
            'Scihub'
        );

        this.initialized = true;
        this.log('Initialized');
    },

    // Register Sci-Hub mirrors as Zotero PDF resolvers
    registerPdfResolvers() {
        try {
            const PREF_KEY = 'extensions.zotero.findPDFs.resolvers';

            // Get current resolvers
            let currentResolvers = [];
            try {
                const currentValue = Zotero.Prefs.get(PREF_KEY);
                if (currentValue) {
                    currentResolvers = JSON.parse(currentValue);
                    if (!Array.isArray(currentResolvers)) {
                        currentResolvers = [];
                    }
                }
            } catch (e) {
                this.log('Failed to parse existing resolvers: ' + e.message);
                currentResolvers = [];
            }

            // Define Sci-Hub resolvers
            const scihubResolvers = this.SCIHUB_MIRRORS.map((mirror, index) => ({
                name: `Sci-Hub (${new URL(mirror).hostname})`,
                method: 'GET',
                url: `${mirror}{doi}`,
                mode: 'html',
                selector: '#pdf, embed[src*=".pdf"], iframe[src*=".pdf"], #buttons a[onclick*="location.href"]',
                attribute: 'src',
                automatic: true,
                _scihubPlugin: true  // Marker to identify our resolvers
            }));

            // Remove existing Sci-Hub resolvers (by our marker or by name pattern)
            const filteredResolvers = currentResolvers.filter(r =>
                !r._scihubPlugin && !r.name?.toLowerCase().includes('sci-hub')
            );

            // Add our resolvers at the end
            const newResolvers = [...filteredResolvers, ...scihubResolvers];

            // Save to preferences
            Zotero.Prefs.set(PREF_KEY, JSON.stringify(newResolvers));

            this.log(`Registered ${scihubResolvers.length} Sci-Hub PDF resolvers`);
            this.log('Total resolvers: ' + newResolvers.length);
        } catch (e) {
            this.log('Failed to register PDF resolvers: ' + e.message);
        }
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
                    // Use oncommand attribute instead of addEventListener
                    menuitem.setAttribute('oncommand', 'Zotero.Scihub.updateSelectedItems(window);');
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
                    menuitem.setAttribute('oncommand', 'Zotero.Scihub.updateSelectedCollection(window);');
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
                    menuitem.setAttribute('oncommand', 'Zotero.Scihub.updateAll();');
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
            const isProcessable = item.isRegularItem();
            const isEditable = libraryId === null || libraryId === '' || Zotero.Libraries.isEditable(libraryId);
            return isProcessable && isEditable;
        });

        await this.updateItems(items);
    },

    // ==================== PDF Download Logic ====================

    async updateItems(items) {
        // Sequentially go through items to avoid rate-limiting
        for (const item of items) {
            // Skip items which are not processable (only process regular items)
            if (!item.isRegularItem()) continue;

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
                    // DDoS protection or other error - open browser for manual download
                    this.showPopup(
                        'Manual download required',
                        `Opening Sci-Hub in browser for "${item.getField('title')}". Error: ${error.message}`,
                        true,
                        10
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

        const title = item.getField('title');
        this.showPopup('Fetching PDF', title);

        // Quick attempt with Semantic Scholar (usually fastest and most reliable for open access)
        try {
            this.log(`Quick try: Semantic Scholar for DOI: ${doi}`);
            const s2Success = await this.trySemanticScholar(doi, item);
            if (s2Success) {
                this.showPopup('PDF Downloaded', 'Downloaded via Semantic Scholar');
                return;
            }
        } catch (e) {
            this.log(`Semantic Scholar failed: ${e.message}`);
        }

        // Quick attempt with LibGen (5 second timeout)
        try {
            this.log(`Quick try: LibGen for DOI: ${doi}`);
            const libgenSuccess = await Promise.race([
                this.tryLibgen(doi, item),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 8000))
            ]);
            if (libgenSuccess) {
                this.showPopup('PDF Downloaded', 'Downloaded via LibGen');
                return;
            }
        } catch (e) {
            this.log(`LibGen failed or timed out: ${e.message}`);
        }

        // All quick attempts failed - open Sci-Hub in browser
        this.log('Auto-download failed, opening Sci-Hub in browser');
        const scihubPageUrl = `https://sci-hub.se/${doi}`;
        this.showPopup('Opening Sci-Hub', `请在浏览器中完成验证后下载\n"${title}"`, false, 8);
        Zotero.launchURL(scihubPageUrl);
    },

    async tryLibgen(doi, item) {
        // Try multiple LibGen scimag mirrors (for scientific articles)
        const scimagMirrors = [
            'https://libgen.rs/scimag/',
            'https://libgen.st/scimag/',
        ];

        for (const mirrorBase of scimagMirrors) {
            try {
                const searchUrl = `${mirrorBase}?q=${encodeURIComponent(doi)}`;
                this.log(`Trying LibGen scimag: ${searchUrl}`);

                const xhr = await Zotero.HTTP.request('GET', searchUrl, {
                    responseType: 'document',
                    timeout: 25000,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                    }
                });

                if (xhr.status === 200 && xhr.responseXML) {
                    // Find the first result row and look for download links
                    const doc = xhr.responseXML;

                    // Look for direct PDF download link first
                    let downloadLink = doc.querySelector('table a[href*="library.lol"]')?.getAttribute('href');

                    // Try alternate download sources
                    if (!downloadLink) {
                        downloadLink = doc.querySelector('table a[href*="libgen.li/get"]')?.getAttribute('href');
                    }
                    if (!downloadLink) {
                        downloadLink = doc.querySelector('table a[href*="libgen.rs/get"]')?.getAttribute('href');
                    }
                    if (!downloadLink) {
                        // Look for any GET link in table rows
                        const allLinks = doc.querySelectorAll('table tr td a');
                        for (const link of allLinks) {
                            const href = link.getAttribute('href');
                            if (href && (href.includes('/get.php') || href.includes('library.lol') || href.includes('/scimag/'))) {
                                downloadLink = href;
                                break;
                            }
                        }
                    }

                    if (downloadLink) {
                        // Ensure it's an absolute URL
                        if (downloadLink.startsWith('/')) {
                            const baseUrl = new URL(mirrorBase);
                            downloadLink = `${baseUrl.origin}${downloadLink}`;
                        }

                        this.log(`Found LibGen download link: ${downloadLink}`);

                        // Try to download the PDF
                        try {
                            await this.attachRemotePDFToItem(downloadLink, item);
                            return true;
                        } catch (e) {
                            this.log(`LibGen download failed: ${e.message}`);
                            // Try to get redirect URL if it's a redirect page
                            if (downloadLink.includes('/get.php') || downloadLink.includes('/scimag/')) {
                                const redirectXhr = await Zotero.HTTP.request('GET', downloadLink, {
                                    responseType: 'document',
                                    timeout: 15000
                                });
                                if (redirectXhr.status === 200 && redirectXhr.responseXML) {
                                    const pdfLink = redirectXhr.responseXML.querySelector('a[href*=".pdf"]')?.getAttribute('href') ||
                                        redirectXhr.responseXML.querySelector('a[href*="library.lol"]')?.getAttribute('href');
                                    if (pdfLink) {
                                        await this.attachRemotePDFToItem(pdfLink, item);
                                        return true;
                                    }
                                }
                            }
                        }
                    }
                }
            } catch (e) {
                this.log(`LibGen mirror ${mirrorBase} failed: ${e.message}`);
            }
        }

        return false;
    },

    async trySemanticScholar(doi, item) {
        // Semantic Scholar API - free, has open access PDFs
        const url = `https://api.semanticscholar.org/graph/v1/paper/DOI:${encodeURIComponent(doi)}?fields=openAccessPdf`;

        const xhr = await Zotero.HTTP.request('GET', url, {
            responseType: 'json',
            timeout: 10000
        });

        if (xhr.status === 200 && xhr.response && xhr.response.openAccessPdf) {
            const pdfUrl = xhr.response.openAccessPdf.url;
            if (pdfUrl) {
                this.log(`Found Semantic Scholar PDF: ${pdfUrl}`);
                await this.attachRemotePDFToItem(pdfUrl, item);
                return true;
            }
        }
        return false;
    },

    async tryDirectPdfDownload(pdfUrl, item) {
        const xhr = await Zotero.HTTP.request('GET', pdfUrl, {
            responseType: 'blob',
            timeout: 30000
        });

        if (xhr.status === 200 && xhr.response && xhr.response.size > 1000) {
            // Check if it's actually a PDF (should start with %PDF)
            const blob = xhr.response;
            const header = await blob.slice(0, 5).text();
            if (header.startsWith('%PDF')) {
                await this.attachRemotePDFToItem(pdfUrl, item);
                return true;
            }
        }
        return false;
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
