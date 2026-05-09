let translateBox = null;
let wordBox = null;
let lastText = "";
let translateTimeout = null;
let isDragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;

// ===== 长句翻译框 =====
function createBox() {
    const host = document.createElement("div");
    host.style.cssText = `all: initial; position: fixed; z-index: 2147483647; pointer-events: none;`;
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });

    const box = document.createElement("div");
    box.style.cssText = `
        position: fixed;
        background: white;
        color: black;
        padding: 10px 14px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        max-width: 300px;
        font-size: 14px;
        line-height: 1.5;
        display: none;
        pointer-events: auto;
        z-index: 2147483647;
        font-family: sans-serif;
        cursor: default;
    `;
    shadow.appendChild(box);

    shadow.addEventListener("click", (e) => {
        if (e.target.dataset.close === "true") {
            box.style.display = "none";
            lastText = "";
        }
    });

    box.addEventListener("mousedown", (e) => {
        if (e.target.dataset.close === "true") return;
        const isDragTarget = e.target.closest("[data-drag='true']");
        if (!isDragTarget) return;

        isDragging = true;
        dragOffsetX = e.clientX - box.getBoundingClientRect().left;
        dragOffsetY = e.clientY - box.getBoundingClientRect().top;
        isDragTarget.style.cursor = "grabbing";
        e.preventDefault();
    });

    document.addEventListener("mousemove", (e) => {
        if (!isDragging) return;
        let px = e.clientX - dragOffsetX;
        let py = e.clientY - dragOffsetY;
        px = Math.max(0, Math.min(px, window.innerWidth - box.offsetWidth));
        py = Math.max(0, Math.min(py, window.innerHeight - box.offsetHeight));
        box.style.left = px + "px";
        box.style.top = py + "px";
    });

    document.addEventListener("mouseup", (e) => {
        if (isDragging) {
            isDragging = false;
            const handle = shadow.querySelector("[data-drag='true']");
            if (handle) handle.style.cursor = "grab";
            e.stopPropagation();
        }
    });

    box._host = host;
    return box;
}

// ===== 单词翻译框 =====
function createWordBox() {
    const host = document.createElement("div");
    host.style.cssText = `all: initial; position: fixed; z-index: 2147483647; pointer-events: none;`;
    document.body.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });

    const box = document.createElement("div");
    box.style.cssText = `
        position: fixed;
        background: #fffbe6;
        color: black;
        padding: 8px 12px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        max-width: 200px;
        font-size: 14px;
        line-height: 1.5;
        display: none;
        pointer-events: auto;
        z-index: 2147483647;
        font-family: sans-serif;
        cursor: default;
        border-left: 3px solid #faad14;
    `;
    shadow.appendChild(box);

    shadow.addEventListener("click", (e) => {
        if (e.target.dataset.close === "true") {
            box.style.display = "none";
        }
    });

    box._host = host;
    return box;
}

// ===== 工具函数 =====
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function (m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ===== 显示长句翻译 =====
function showTranslate(text, result, x, y) {
    if (!translateBox || !document.body.contains(translateBox._host)) {
        translateBox = createBox();
    }

    translateBox.innerHTML = `
        <div style="position:relative;">
            <div data-drag="true" style="
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: 4px;
                cursor: grab;
            ">
                <div style="color:#aaa;font-size:12px;pointer-events:none;">原文</div>
                <span data-close="true"
                      style="cursor:pointer;font-size:16px;color:#aaa;line-height:1;pointer-events:auto;">✖</span>
            </div>
            <div style="max-height:120px; overflow-y:auto;">${escapeHtml(text)}</div>
            <hr style="border:0;border-top:1px solid #eee;margin:6px 0;">
            <div style="color:#aaa;font-size:12px;margin-bottom:4px;">翻译</div>
            <div style="max-height:120px; overflow-y:auto;">${escapeHtml(result)}</div>
        </div>
    `;

    translateBox.style.display = "block";

    let px = x + 10;
    let py = y + 10;
    if (px + 300 > window.innerWidth) px = window.innerWidth - 316;
    if (py + translateBox.offsetHeight > window.innerHeight) py = y - translateBox.offsetHeight - 10;

    translateBox.style.left = px + "px";
    translateBox.style.top = py + "px";
}

// ===== 显示单词翻译 =====
function showWordTranslate(text, result, x, y) {
    if (!wordBox || !document.body.contains(wordBox._host)) {
        wordBox = createWordBox();
    }

    wordBox.innerHTML = `
        <div style="position:relative; padding-top:2px;">
            <span data-close="true"
                  style="position:absolute;top:0;right:0;cursor:pointer;font-size:14px;color:#aaa;line-height:1;">✖</span>
            <div style="color:#aaa;font-size:11px;margin-bottom:2px;">单词</div>
            <div style="font-weight:bold;">${escapeHtml(text)}</div>
            <hr style="border:0;border-top:1px solid #eee;margin:4px 0;">
            <div>${escapeHtml(result)}</div>
        </div>
    `;

    wordBox.style.display = "block";

    let px = x + 10;
    let py = y + 10;
    if (px + 200 > window.innerWidth) px = window.innerWidth - 216;
    if (py + wordBox.offsetHeight > window.innerHeight) py = y - wordBox.offsetHeight - 10;

    wordBox.style.left = px + "px";
    wordBox.style.top = py + "px";
}

// ===== 获取选中文字 =====
function getSelectedText(activeElement) {
    let text = "";
    const selection = window.getSelection();
    text = selection.toString().trim();

    if (!text && activeElement && (activeElement.tagName === "TEXTAREA" || activeElement.tagName === "INPUT")) {
        const start = activeElement.selectionStart;
        const end = activeElement.selectionEnd;
        if (start !== end) {
            text = activeElement.value.substring(start, end).trim();
        }
    }

    if (!text && activeElement && activeElement.isContentEditable) {
        if (selection.rangeCount > 0) {
            text = selection.toString().trim();
        }
    }

    return text;
}

// ===== 事件监听 =====

document.addEventListener("mouseup", (e) => {
    if (translateBox?._host?.contains(e.target)) return;
    if (wordBox?._host?.contains(e.target)) return;

    if (translateTimeout) clearTimeout(translateTimeout);

    const activeElement = document.activeElement;
    const isInEditable = activeElement && (
        activeElement.tagName === "TEXTAREA" ||
        activeElement.tagName === "INPUT" ||
        activeElement.isContentEditable
    );
    const delay = isInEditable ? 300 : 100;

    translateTimeout = setTimeout(() => {
        // ✅ 双击时跳过
        if (isDoubleClick) return;

        const currentActive = document.activeElement;
        let text = getSelectedText(currentActive);

        if (!text || text.length < 1) return;
        if (text === lastText) return;
        lastText = text;

        let x = e.clientX;
        let y = e.clientY;

        chrome.runtime.sendMessage({ text: text }, (res) => {
            if (res) showTranslate(text, res, x, y);
        });
    }, delay);
});

let isDoubleClick = false;

// 双击 → 单词翻译
document.addEventListener("dblclick", (e) => {
    if (translateBox?._host?.contains(e.target)) return;
    if (wordBox?._host?.contains(e.target)) return;

    const text = window.getSelection().toString().trim();
    if (!text || text.length < 1) return;

    // ✅ 标记这次是双击，阻止 mouseup 触发长句翻译
    isDoubleClick = true;
    if (translateTimeout) clearTimeout(translateTimeout);
    lastText = text; // 防止 mouseup 再次触发

    chrome.runtime.sendMessage({ text }, (res) => {
        if (res) showWordTranslate(text, res, e.clientX, e.clientY);
        isDoubleClick = false;
    });
});

// 点击外部关闭
document.addEventListener("click", (e) => {
    if (translateBox && translateBox.style.display !== "none") {
        if (!translateBox._host?.contains(e.target)) {
            translateBox.style.display = "none";
            lastText = "";
        }
    }
    if (wordBox && wordBox.style.display !== "none") {
        if (!wordBox._host?.contains(e.target)) {
            wordBox.style.display = "none";
        }
    }
});

// Ctrl+T 快捷键
document.addEventListener("keyup", (e) => {
    if (e.ctrlKey && e.key === 't') {
        const text = window.getSelection().toString().trim();
        if (text) {
            chrome.runtime.sendMessage({ text: text }, (res) => {
                if (res) showTranslate(text, res, 100, 100);
            });
        }
    }
});