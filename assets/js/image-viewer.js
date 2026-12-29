(() => {
    if (!window.HTMLDialogElement?.prototype.showModal) return;

    const viewer = document.createElement('dialog');
    viewer.className = 'image-viewer';
    viewer.setAttribute('aria-label', '图片查看器');
    viewer.innerHTML = `
        <div class="image-stage"><img draggable="false" alt=""></div>
        <div class="image-tools">
            <button type="button" aria-label="缩小" title="缩小 (−)">−</button>
            <output aria-live="off"></output>
            <button type="button" aria-label="放大" title="放大 (+)">＋</button>
            <button type="button" title="原始尺寸 (1)">1:1</button>
            <button type="button" title="适应窗口 (0)">适应</button>
            <button type="button" title="关闭 (Esc)" autofocus>关闭</button>
        </div>`;
    const stage = viewer.querySelector('.image-stage');
    const image = stage.querySelector('img');
    const percent = viewer.querySelector('output');
    const [minus, plus, actual, fit, close] = viewer.querySelectorAll('button');
    const pointers = new Map();
    let scale, minimum, x, y;
    let moved = false;

    function constrain(position, size, viewport) {
        const limit = Math.max(0, (size * scale - viewport) / 2);
        return Math.max(-limit, Math.min(position, limit));
    }

    function draw() {
        x = constrain(x, image.naturalWidth, stage.clientWidth);
        y = constrain(y, image.naturalHeight, stage.clientHeight);
        image.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${scale})`;
        stage.classList.toggle('pan', scale > minimum);
        percent.value = Math.round(scale * 100) + '%';
        minus.disabled = scale <= minimum;
        plus.disabled = scale >= 8;
    }

    function reset() {
        if (!viewer.open || !image.naturalWidth) return;
        minimum = Math.min(1, stage.clientWidth / image.naturalWidth, stage.clientHeight / image.naturalHeight);
        scale = minimum;
        x = y = 0;
        draw();
    }

    // Keep the image point under the cursor or pinch midpoint stationary.
    function zoom(next, cx = 0, cy = 0) {
        if (!scale) return;
        next = Math.max(minimum, Math.min(8, next));
        x = cx + (x - cx) * next / scale;
        y = cy + (y - cy) * next / scale;
        scale = next;
        draw();
    }

    function open(source) {
        if (!source.naturalWidth) return;
        if (!viewer.isConnected) document.body.append(viewer);
        scale = 0;
        image.alt = source.alt;
        image.src = source.currentSrc || source.src;
        viewer.showModal();
        if (image.complete) reset();
    }

    image.onload = reset;
    viewer.onclose = () => {
        pointers.clear();
        image.removeAttribute('src');
    };
    window.addEventListener('resize', reset);
    minus.onclick = () => zoom(scale / 1.4);
    plus.onclick = () => zoom(scale * 1.4);
    actual.onclick = () => zoom(1);
    fit.onclick = reset;
    close.onclick = () => viewer.close();

    viewer.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        switch (event.key) {
            case '+': case '=': plus.click(); break;
            case '-': minus.click(); break;
            case '1': actual.click(); break;
            case '0': reset(); break;
            case 'ArrowLeft': x += 48; break;
            case 'ArrowRight': x -= 48; break;
            case 'ArrowUp': y += 48; break;
            case 'ArrowDown': y -= 48; break;
            default: return;
        }
        event.preventDefault();
        if (scale) draw();
    });

    stage.addEventListener('wheel', event => {
        event.preventDefault();
        const delta = event.deltaMode === 0 ? event.deltaY : event.deltaY * 16;
        zoom(scale * Math.exp(-delta * 0.002), event.clientX - stage.clientWidth / 2,
            event.clientY - stage.clientHeight / 2);
    }, { passive: false });

    function gesture() {
        const [a, b = a] = pointers.values();
        return {
            x: (a.clientX + b.clientX - stage.clientWidth) / 2,
            y: (a.clientY + b.clientY - stage.clientHeight) / 2,
            distance: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
        };
    }

    stage.onpointerdown = event => {
        if (event.button !== 0 || pointers.size >= 2 || !scale) return;
        moved = pointers.size > 0;
        pointers.set(event.pointerId, event);
        stage.setPointerCapture(event.pointerId);
    };
    stage.onpointermove = event => {
        const previous = pointers.get(event.pointerId);
        if (!previous) return;
        if (!moved && Math.hypot(event.clientX - previous.clientX, event.clientY - previous.clientY) < 4) return;
        moved = true;
        const before = gesture();
        pointers.set(event.pointerId, event);
        const after = gesture();
        x += after.x - before.x;
        y += after.y - before.y;
        zoom(before.distance ? scale * after.distance / before.distance : scale, after.x, after.y);
    };
    stage.onpointerup = event => {
        const start = pointers.get(event.pointerId);
        if (!start) return;
        pointers.delete(event.pointerId);
        if (moved) return;
        if (start.target === stage) viewer.close();
        else if (scale > minimum) reset();
        else zoom(Math.max(1, scale * 2), event.clientX - stage.clientWidth / 2, event.clientY - stage.clientHeight / 2);
    };
    stage.onlostpointercapture = stage.onpointercancel = event => pointers.delete(event.pointerId);

    for (const source of document.querySelectorAll('main img, article img, .page-content img')) {
        if (source.closest('button, [onclick], [usemap], [data-no-zoom], [role="button"]')) continue;
        const link = source.closest('a');
        if (link && (link.href !== source.src || link.hasAttribute('download'))) continue;
        source.classList.add('zoomable');
        if (!link) {
            source.tabIndex = 0;
            source.setAttribute('role', 'button');
            source.setAttribute('aria-label', '放大图片' + (source.alt ? '：' + source.alt : ''));
            source.onkeydown = event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    open(source);
                }
            };
        }
        (link || source).addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !source.naturalWidth) return;
            event.preventDefault();
            open(source);
        });
    }
})();
