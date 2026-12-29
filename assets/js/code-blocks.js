(() => {
    const names = {
        c: 'C', cpp: 'C++', csharp: 'C#', python: 'Python', cmake: 'CMake',
        jsonc: 'JSONC', json: 'JSON', yaml: 'YAML', riscv: 'RISC-V', tcl: 'Tcl',
        javascript: 'JavaScript', js: 'JavaScript', powershell: 'PowerShell',
        html: 'HTML', css: 'CSS', bash: 'Bash', plaintext: '文本'
    };

    for (const code of document.querySelectorAll('pre > code')) {
        const pre = code.parentElement;
        if (pre.closest('.code-block')) continue;
        const source = code.textContent;
        if (!source.trim()) continue;

        const block = document.createElement('div');
        block.className = 'code-block';
        block.innerHTML = `
            <div class="code-tools">
                <span></span>
                <button type="button" aria-live="polite">复制</button>
            </div>
            <div class="code-body"><div class="line-numbers" aria-hidden="true"></div></div>`;
        const language = code.className.match(/\blang(?:uage)?-([\w-]+)/i)?.[1].toLowerCase();
        block.querySelector('span').textContent = names[language] || language || '代码';
        const copy = block.querySelector('button');
        const numbers = block.querySelector('.line-numbers');
        pre.before(block);
        block.querySelector('.code-body').append(pre);
        pre.tabIndex = 0;

        const count = source.replace(/\n$/, '').split('\n').length;
        numbers.textContent = Array.from({ length: count }, (_, i) => i + 1).join('\n');

        let timer;
        copy.onclick = async () => {
            clearTimeout(timer);
            try {
                await navigator.clipboard.writeText(source);
                copy.textContent = '已复制';
            } catch {
                const range = document.createRange();
                range.selectNodeContents(code);
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                copy.textContent = '已选中，请手动复制';
            }
            timer = setTimeout(() => { copy.textContent = '复制'; }, 2400);
        };
    }
})();
