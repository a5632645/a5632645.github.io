let buttons = document.querySelectorAll(".hideable-btn")
for (let i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", function() {
        let id = buttons[i].id;
        let d = document.querySelector("#"+id+"-div");
        if (d.classList.contains("invisable")) {
            d.classList.remove("invisable");
            buttons[i].textContent = "隐藏";
        }
        else {
            buttons[i].textContent = "显示";
            d.classList.add("invisable");
        }
    });
    buttons[i].textContent = "显示";
}

let flash_links = document.querySelectorAll(".flash-link");
for (let i = 0; i < flash_links.length; i++) {
    flash_links[i].addEventListener("click", function() {
        let target = flash_links[i].getAttribute('href');
        let item = document.querySelector(target)
        item.classList.add('flash-animation');
        setTimeout(function() {
            item.classList.remove('flash-animation');
        }, 2000);
    });
}

const articleMode = document.body.hasAttribute('data-catalog');
// Keep existing section IDs stable, even when the article title repeats a heading.
function addPermalinks() {
    const message = document.createElement('div');
    message.className = 'copy-status';
    message.setAttribute('role', 'status');
    document.body.append(message);
    let timer;

    const headings = [...document.querySelectorAll('h2, h3, h4, h5')];
    if (articleMode) headings.push(...document.querySelectorAll('h1'));
    for (const heading of headings) {
        const label = heading.textContent.trim();
        if (!label) continue;
        const entry = heading.closest('article > header')?.parentElement;
        const target = entry?.id ? entry : heading;
        if (!target.id) {
            const base = label.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'section';
            let id = base;
            for (let n = 2; document.getElementById(id); n++) id = base + '-' + n;
            target.id = id;
        }

        const link = document.createElement('a');
        link.className = 'permalink';
        link.href = '#' + encodeURIComponent(target.id);
        link.setAttribute('aria-label', '复制链接：' + label);
        link.title = '复制本节链接';
        link.addEventListener('click', async event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            try {
                await navigator.clipboard.writeText(link.href);
                message.textContent = '已复制本节链接';
                clearTimeout(timer);
                timer = setTimeout(() => { message.textContent = ''; }, 1800);
            } catch {
                window.prompt('请手动复制本节链接', link.href);
            }
        });
        heading.append(link);
    }
}

addPermalinks();
const headings = [...document.querySelectorAll(articleMode ? 'h2, h3, h4, h5' : '.section-title')]
    .filter(heading => heading.textContent.trim());
const levels = [...new Set(headings.map(heading => heading.tagName))].sort().slice(0, 2);
const sectionTitles = articleMode ? headings.filter(heading => levels.includes(heading.tagName)) : headings;
const pageHeader = document.querySelector('.page-header');

// Expose the measured header height to CSS so the catalog and
// anchor scrolling line up right below the sticky header.
function updateHeaderHeight() {
    if (pageHeader) {
        document.documentElement.style.setProperty(
            '--page-header-height',
            pageHeader.offsetHeight + 'px'
        );
    }
}

updateHeaderHeight();
window.addEventListener('resize', updateHeaderHeight);
window.addEventListener('load', updateHeaderHeight);

// Pages without sections get no catalog.
if (sectionTitles.length > 0) {
    document.body.classList.add('has-catalog');

    const pageBody = articleMode ? document.querySelector('.article-meta') : document.querySelector('.page-body') || document.body;
    pageBody.insertAdjacentHTML(articleMode ? 'afterend' : 'afterbegin', `
        <nav class="catalog" aria-label="Catalog">
            <button class="catalog-label" type="button" aria-expanded="true" aria-controls="catalog-list">Catalog</button>
            <div class="catalog-list" id="catalog-list"></div>
        </nav>
    `);

    const catalog = document.querySelector('.catalog');
    const ul = catalog.querySelector('.catalog-list');
    const catalogEntries = [];
    let currentLink;

    sectionTitles.forEach(function(item) {
        const target = !articleMode && item.parentElement && item.parentElement.tagName === 'SECTION'
            ? item.parentElement
            : item;

        const link = document.createElement('a');
        link.textContent = item.textContent;
        if (articleMode) {
            link.href = '#' + encodeURIComponent(item.id);
            link.classList.toggle('subheading', item.tagName === levels[1]);
        } else {
            link.href = 'javascript:void(0)';
            link.onclick = () => target.scrollIntoView();
        }
        ul.appendChild(link);
        catalogEntries.push({ link: link, target: target });
    });

    // Move only the sidebar, never the document. Leave manual scrolling alone
    // until the reader enters another section or the viewport changes.
    function revealCurrentLink() {
        if (catalog.scrollHeight <= catalog.clientHeight) return;
        const bounds = catalog.getBoundingClientRect();
        const item = currentLink.getBoundingClientRect();
        if (item.top < bounds.top || item.bottom > bounds.bottom) {
            catalog.scrollTop += item.top - bounds.top - (bounds.height - item.height) / 2;
        }
    }

    function updateActiveEntry(event) {
        const offset = (pageHeader ? pageHeader.offsetHeight : 0) + 12;
        let activeIndex = 0;

        for (let i = 0; i < catalogEntries.length; i++) {
            if (catalogEntries[i].target.getBoundingClientRect().top <= offset) {
                activeIndex = i;
            } else {
                break;
            }
        }

        // Near the bottom of a scrollable page the last
        // (possibly short) section wins.
        const scrollHeight = document.documentElement.scrollHeight;
        if (scrollHeight > window.innerHeight + 1 &&
            window.innerHeight + window.scrollY >= scrollHeight - 2) {
            activeIndex = catalogEntries.length - 1;
        }

        const next = catalogEntries[activeIndex].link;
        if (next === currentLink) {
            if (event?.type !== 'scroll') revealCurrentLink();
            return;
        }
        currentLink?.classList.remove('active');
        currentLink?.removeAttribute('aria-current');
        currentLink = next;
        currentLink.classList.add('active');
        currentLink.setAttribute('aria-current', 'location');
        revealCurrentLink();
    }

    window.addEventListener('scroll', updateActiveEntry, { passive: true });
    window.addEventListener('resize', updateActiveEntry);
    window.addEventListener('load', updateActiveEntry);

    // Re-evaluate when late content (images, MathJax) changes page height.
    if ('ResizeObserver' in window) {
        new ResizeObserver(updateActiveEntry).observe(document.body);
    }

    updateActiveEntry();

    // On narrow screens the label toggles the floating list;
    // on wide screens the list is always visible.
    const catalogLabel = catalog.querySelector('.catalog-label');
    if (articleMode) {
        catalogLabel.textContent = '章节目录';
        catalog.setAttribute('aria-label', '章节目录');
    }
    const narrowScreen = window.matchMedia('(max-width: 767px)');

    function syncCatalogState() {
        const expanded = !narrowScreen.matches || catalog.classList.contains('open');
        catalogLabel.setAttribute('aria-expanded', String(expanded));
    }

    catalogLabel.addEventListener('click', function() {
        if (!narrowScreen.matches) {
            return;
        }
        catalog.classList.toggle('open');
        syncCatalogState();
    });

    narrowScreen.addEventListener('change', function() {
        catalog.classList.remove('open');
        syncCatalogState();
    });

    syncCatalogState();
    if (articleMode) {
        ul.addEventListener('click', event => {
            if (event.target.closest('a') && narrowScreen.matches) {
                catalog.classList.remove('open');
                syncCatalogState();
            }
        });
    }
}

if (location.hash) document.querySelector(':target')?.scrollIntoView();
