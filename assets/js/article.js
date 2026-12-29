(() => {
    const root = new URL("../../", document.currentScript.src);
    const url = path => new URL(path, root).href;

    function stylesheet(path, media = "all") {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.media = media;
        link.href = url(path);
        document.head.append(link);
    }

    function script(path, ready) {
        const element = document.createElement("script");
        element.src = url(path);
        if (ready) element.onload = ready;
        document.head.append(element);
    }

    if (!document.querySelector('meta[name="viewport"]')) {
        const viewport = document.createElement("meta");
        viewport.name = "viewport";
        viewport.content = "width=device-width, initial-scale=1";
        document.head.append(viewport);
    }
    for (const name of ["base", "components", "article"]) {
        stylesheet("assets/css/" + name + ".css");
    }

    function init() {
        const body = document.body;
        let title = body.querySelector("h1");
        if (!title) {
            title = document.createElement("h1");
            title.textContent = document.title;
            body.prepend(title);
        }
        if (!document.title) document.title = title.textContent;

        const header = document.createElement("header");
        header.className = "page-header";
        header.innerHTML = '<a href="index.html">← 首页</a><nav aria-label="站点导航">' +
            '<a href="archive.html">归档</a><a href="about.html">关于</a></nav>';
        for (const link of header.querySelectorAll("a")) {
            link.href = url(link.getAttribute("href"));
        }
        body.prepend(header);

        // Keep existing interactive nodes in place, including canvases and media.
        body.classList.add("page-content");
        body.dataset.catalog = "";
        const page = decodeURIComponent(location.pathname.slice(root.pathname.length));
        const parts = page.split("/").filter(Boolean);
        if (!page.endsWith("/")) parts.pop();
        const category = parts.map(part => {
            if (/^(dsp|mcu)$/i.test(part)) return part.toUpperCase();
            return part.replace(/-/g, " ").replace(/^./, c => c.toUpperCase());
        }).join(" / ");
        const meta = document.createElement("p");
        meta.className = "article-meta";
        meta.textContent = category;
        title.after(meta);
        script("assets/js/article-dates.js", () => {
            const date = window.articleDates?.[page.endsWith("/") ? page + "index.html" : page];
            if (!date) return;
            const time = document.createElement("time");
            time.dateTime = date;
            time.textContent = date.replaceAll("-", "/");
            meta.prepend("更新于 ", time, category ? " · " : "");
        });
        script("assets/js/main.js");
        if (body.querySelector("img")) {
            stylesheet("assets/css/image-viewer.css");
            script("assets/js/image-viewer.js");
        }

        const footer = document.createElement("footer");
        footer.innerHTML = '<a href="#top">返回顶部 ↑</a>';
        body.append(footer);

        if (body.querySelector("pre > code")) {
            stylesheet("assets/css/code-blocks.css");
            script("assets/js/code-blocks.js");
            const cdn = "https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.11.1/";
            stylesheet(cdn + "styles/default.min.css", "(prefers-color-scheme: light)");
            stylesheet(cdn + "styles/github-dark.min.css", "(prefers-color-scheme: dark)");
            script(cdn + "highlight.min.js", () => {
                document.querySelectorAll("pre > code").forEach(code => {
                    const language = code.className.match(/\blang(?:uage)?-([\w-]+)/)?.[1];
                    if (!language || window.hljs.getLanguage(language)) window.hljs.highlightElement(code);
                });
            });
        }
        const nodes = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        while (nodes.nextNode()) {
            const node = nodes.currentNode;
            if (node.parentElement.closest("script, style, pre, code")) continue;
            if (/\\[[(]|\$\$|\\begin\{/.test(node.data)) {
                script("https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js");
                break;
            }
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
