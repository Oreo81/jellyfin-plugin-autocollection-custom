// Auto Collections: adds a "Collections" tab next to Home and Favorites on the home page.
// Injected into index.html through the File Transformation plugin.
(function () {
    if (window.autoCollectionsHomeTab) {
        return;
    }

    // jellyfin-web activates tab N by showing the N-th .tabContent of the page, so the
    // tab's index has to be its position: 0 = Home, 1 = Favorites, then the Custom Tabs
    // panels (2, 3, ...) if any, then this one, always appended last.
    const BUTTON_ID = 'autoCollectionsTabButton';
    const CONTENT_ID = 'autoCollectionsTab';

    const state = window.autoCollectionsHomeTab = {
        configPromise: null,
        renderedFor: null,
        pending: false
    };

    const escapeHtml = (text) => String(text == null ? '' : text).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    function isAuthenticated() {
        return typeof ApiClient !== 'undefined'
            && typeof ApiClient.getCurrentUserId === 'function'
            && !!ApiClient.getCurrentUserId();
    }

    function isHomePage() {
        const hash = window.location.hash;
        return hash === '' || hash === '#/' || hash.startsWith('#/home');
    }

    function loadConfig() {
        if (!state.configPromise) {
            state.configPromise = ApiClient.getJSON(ApiClient.getUrl('AutoCollections/HomeTab'))
                .catch((error) => {
                    console.warn('AutoCollections: could not read the home tab settings', error);
                    state.configPromise = null;
                    return { Enabled: false };
                });
        }
        return state.configPromise;
    }

    // Hides the Collections library in My media (tiles and the small buttons) when the
    // setting says so. Its id comes from the user's views; plain CSS does the rest.
    const MY_MEDIA_STYLE_ID = 'autoCollectionsMyMediaStyle';
    async function applyMyMedia(config) {
        let style = document.getElementById(MY_MEDIA_STYLE_ID);
        if (config.ShowInMyMedia !== false) {
            style?.remove();
            return;
        }
        if (!state.boxSetsViewId) {
            const views = await ApiClient.getUserViews({}, ApiClient.getCurrentUserId()).catch(() => null);
            const view = views && (views.Items || []).find((v) => v.CollectionType === 'boxsets');
            if (!view) {
                return;
            }
            state.boxSetsViewId = String(view.Id).replace(/[^0-9a-fA-F-]/g, '');
        }
        const id = state.boxSetsViewId;
        const css = '.homeSectionsContainer .card[data-id="' + id + '" i],\n'
            + '.homeSectionsContainer a.homeLibraryButton[href*="' + id + '" i] { display: none !important; }';
        if (!style) {
            style = document.createElement('style');
            style.id = MY_MEDIA_STYLE_ID;
            document.head.appendChild(style);
        }
        if (style.textContent !== css) {
            style.textContent = css;
        }
    }

    function removeTab() {
        document.getElementById(BUTTON_ID)?.remove();
        document.getElementById(CONTENT_ID)?.remove();
        state.renderedFor = null;
        state.wasActive = false;
    }

    async function ensureTab() {
        if (!isAuthenticated()) {
            removeTab();
            return;
        }
        if (!isHomePage()) {
            return;
        }
        loadConfig().then(applyMyMedia);

        const favorites = document.getElementById('favoritesTab');
        const slider = document.querySelector('.skinHeader .emby-tabs-slider') || document.querySelector('.emby-tabs-slider');
        if (!favorites || !slider) {
            return;
        }
        // The header holds the home tabs only while the home page is shown.
        const tabButtons = slider.querySelectorAll('.emby-tab-button');
        if (!slider.querySelector('.emby-tab-button[data-index="1"]') || tabButtons.length < 2) {
            return;
        }

        const config = await loadConfig();
        if (!config.Enabled) {
            removeTab();
            return;
        }

        let content = document.getElementById(CONTENT_ID);
        if (!content) {
            content = document.createElement('div');
            content.className = 'tabContent pageTabContent';
            content.id = CONTENT_ID;
            state.renderedFor = null;
        }
        // Keep it the last panel, and its index equal to its position.
        const page = favorites.parentNode;
        if (content.parentNode !== page || page.lastElementChild !== content) {
            page.appendChild(content);
        }
        const tabIndex = String(Array.prototype.indexOf.call(page.querySelectorAll('.tabContent'), content));
        content.setAttribute('data-index', tabIndex);

        let button = document.getElementById(BUTTON_ID);
        if (!button) {
            const label = document.createElement('div');
            label.className = 'emby-button-foreground';
            label.textContent = config.Title || 'Collections';

            button = document.createElement('button');
            button.type = 'button';
            button.setAttribute('is', 'emby-button');
            button.className = 'emby-tab-button emby-button';
            button.id = BUTTON_ID;
            button.appendChild(label);
        }
        if (button.parentNode !== slider || slider.lastElementChild !== button) {
            slider.appendChild(button);
        }
        button.setAttribute('data-index', tabIndex);

        // Render when the tab is opened (every visit), not on every change of the page:
        // re-creating the cards restarts their hover animation.
        const active = content.classList.contains('is-active');
        if (active && (!state.wasActive || state.renderedFor === null)) {
            render(content, config);
        }
        state.wasActive = active;
    }

    function cardHtml(item) {
        const serverId = ApiClient.serverId();
        const href = '#/details?id=' + encodeURIComponent(item.Id) + '&serverId=' + encodeURIComponent(serverId);
        const tag = item.ImageTags && item.ImageTags.Primary;
        const image = tag
            ? ApiClient.getScaledImageUrl(item.Id, { type: 'Primary', tag: tag, maxWidth: 400, quality: 90 })
            : null;
        const count = item.ChildCount;
        const secondary = typeof count === 'number'
            ? count + (count > 1 ? ' éléments' : ' élément')
            : '';

        // data-id + data-serverid + data-type let jellyfin-web's item container open the usual
        // context menu on right click (edit images, metadata, refresh...).
        return '<div class="card portraitCard card-hoverable" data-id="' + escapeHtml(item.Id)
            + '" data-serverid="' + escapeHtml(serverId) + '" data-type="BoxSet" data-isfolder="true">'
            + '<div class="cardBox cardBox-bottompadded">'
            + '<div class="cardScalable">'
            + '<div class="cardPadder cardPadder-portrait"></div>'
            + (image
                ? '<a class="cardImageContainer coveredImage cardContent" href="' + href + '" aria-label="' + escapeHtml(item.Name)
                    + '" style="background-image:url(\'' + image + '\')"></a>'
                : '<a class="cardImageContainer cardContent defaultCardBackground defaultCardBackground1" href="' + href + '" aria-label="'
                    + escapeHtml(item.Name) + '"><span class="cardImageIcon material-icons folder" aria-hidden="true"></span></a>')
            + '</div>'
            + '<div class="cardText cardTextCentered cardText-first"><bdi><a href="' + href + '" class="textActionButton">'
            + escapeHtml(item.Name) + '</a></bdi></div>'
            + (secondary ? '<div class="cardText cardTextCentered cardText-secondary"><bdi>' + secondary + '</bdi></div>' : '')
            + '</div></div>';
    }

    async function fetchCollections(userId) {
        const result = await ApiClient.getItems(userId, {
            IncludeItemTypes: 'BoxSet',
            Recursive: true,
            SortBy: 'SortName',
            SortOrder: 'Ascending',
            Fields: 'PrimaryImageAspectRatio,ChildCount',
            ImageTypeLimit: 1,
            EnableImageTypes: 'Primary'
        });
        return (result && result.Items) || [];
    }

    // After an edit from the context menu (new image, deletion...), jellyfin-web asks the
    // container to refresh itself: tell it how to reload and draw the cards.
    function wireItemsContainer(content, userId) {
        const container = content.querySelector('.itemsContainer');
        if (!container) {
            return;
        }
        container.fetchData = () => fetchCollections(userId);
        container.getItemsHtml = (items) => items.map(cardHtml).join('');
        container.afterRefresh = (items) => {
            const count = content.querySelector('.autoCollectionsCount');
            if (count) {
                count.textContent = '(' + ((items && items.length) || 0) + ')';
            }
        };
    }

    async function render(content, config) {
        const userId = ApiClient.getCurrentUserId();
        // Re-render on every visit (cheap) but never twice at the same time.
        if (state.renderedFor === 'loading') {
            return;
        }
        state.renderedFor = 'loading';

        try {
            const items = await fetchCollections(userId);
            const title = escapeHtml(config.Title || 'Collections');

            content.innerHTML = '<div class="sections"><div class="verticalSection">'
                + '<div class="sectionTitleContainer sectionTitleContainer-cards padded-left">'
                + '<h2 class="sectionTitle sectionTitle-cards">' + title
                + ' <span class="autoCollectionsCount" style="opacity:.6;font-weight:normal">(' + items.length + ')</span></h2></div>'
                + (items.length
                    ? '<div is="emby-itemscontainer" class="itemsContainer vertical-wrap padded-left padded-right">' + items.map(cardHtml).join('') + '</div>'
                    : '<p class="padded-left">Aucune collection pour le moment.</p>')
                + '</div></div>';
            wireItemsContainer(content, userId);
            state.renderedFor = userId;
        } catch (error) {
            console.error('AutoCollections: could not list collections', error);
            content.innerHTML = '<p class="padded-left">Impossible de charger les collections.</p>';
            state.renderedFor = null;
        }
    }

    function schedule() {
        if (state.pending) {
            return;
        }
        state.pending = true;
        setTimeout(() => {
            state.pending = false;
            ensureTab();
        }, 150);
    }

    // The header tabs are rebuilt on every navigation, and the tab content only
    // becomes visible once jellyfin-web marks it active: watch for both.
    const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            const target = mutation.target;
            // Our own cards changing (render, hover effects of the theme) is not a reason to look again.
            if (target.closest && target.id !== CONTENT_ID && target.closest('#' + CONTENT_ID)) {
                continue;
            }
            if (mutation.type === 'attributes') {
                if (target.id === CONTENT_ID && target.classList.contains('is-active')) {
                    schedule();
                    return;
                }
                continue;
            }
            if (target.closest && (target.closest('.skinHeader') || target.closest('.homePage'))) {
                schedule();
                return;
            }
        }
    });

    // Icon like Home and Favorites. Themes such as ElegantFin draw those icons with a
    // :before rule keyed on the tab index, which has no entry for an extra tab: add one,
    // shown under the same condition (.noHomeButtonHeader) so all tabs stay consistent.
    function addIconStyle() {
        if (document.getElementById('autoCollectionsTabStyle')) {
            return;
        }
        const style = document.createElement('style');
        style.id = 'autoCollectionsTabStyle';
        style.textContent = '.noHomeButtonHeader #' + BUTTON_ID + ':before {'
            + 'content: "\\e04a";'
            + 'font-family: "Material Icons Round", "Material Icons";'
            + 'padding-inline-end: 0.5ch; font-size: 1.2em; font-variation-settings: "FILL" 0; }';
        document.head.appendChild(style);
    }

    function start() {
        addIconStyle();
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        window.addEventListener('hashchange', schedule);
        document.addEventListener('viewshow', schedule);
        schedule();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
