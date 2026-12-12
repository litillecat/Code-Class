
"use strict";

// عناصر المحرر
const codeInput = document.getElementById("codeInput");
const previewFrame = document.getElementById("previewFrame");

const runBtn = document.getElementById("runBtn");
const resetBtn = document.getElementById("resetBtn");
const backBtn = document.getElementById("backBtn");

const highlight = document.getElementById("highlight");
const lineNumbers = document.getElementById("lineNumbers");
const suggestions = document.getElementById("suggestions");

// الكود الافتراضي
const defaultCode = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>صفحتي الأولى</title>
</head>
<body>
    <h1>مرحباً بالعالم!</h1>
    <p>هذه أول صفحة HTML لي.</p>
</body>
</html>`;

// الوسوم التي لا تحتاج إغلاق
const voidTags = [
    "area", "base", "br", "col", "embed",
    "hr", "img", "input", "link", "meta",
    "param", "source", "track", "wbr"
];

// قائمة الوسوم
const tagNames = [
    "html", "head", "body", "title", "meta",
    "h1", "h2", "h3", "p", "div", "span",
    "button", "img", "a", "ul", "ol", "li",
    "br", "hr", "input", "form", "section",
    "header", "footer", "main"
];

// حماية النص
function escapeHTML(text) {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

// تلوين الوسوم
function colorTag(tag) {
    const match = tag.match(
        /^(<\/?)([a-zA-Z][a-zA-Z0-9-]*)([\s\S]*?)(\/?>)$/
    );

    if (!match) {
        return escapeHTML(tag);
    }

    const opening = escapeHTML(match[1]);

    const name =
        `<span class="token-tag">${escapeHTML(match[2])}</span>`;

    const ending = escapeHTML(match[4]);

    const attributes = match[3].replace(
        /([a-zA-Z_:][a-zA-Z0-9_:.-]*)(\s*=\s*)("[^"]*"|'[^']*')/g,
        '<span class="token-attr">$1</span>$2<span class="token-string">$3</span>'
    );

    return opening + name + attributes + ending;
}

// تلوين الأكواد
function highlightCode(code) {
    const pattern =
        /(<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/?[a-zA-Z][^>]*>)/gi;

    let result = "";
    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(code)) !== null) {
        result += escapeHTML(
            code.slice(lastIndex, match.index)
        );

        const token = match[0];

        if (token.startsWith("<!--")) {
            result +=
                `<span class="token-comment">${escapeHTML(token)}</span>`;
        } else if (/^<!DOCTYPE/i.test(token)) {
            result +=
                `<span class="token-doctype">${escapeHTML(token)}</span>`;
        } else {
            result += colorTag(token);
        }

        lastIndex = pattern.lastIndex;
    }

    result += escapeHTML(code.slice(lastIndex));

    return result;
}

// تحديث أرقام الأسطر والتلوين
function updateEditor() {
    const code = codeInput.value;

    highlight.innerHTML = highlightCode(code) + "\n";

    const count = code.split("\n").length;

    lineNumbers.innerHTML = Array.from(
        { length: count },
        (_, index) => `<div>${index + 1}</div>`
    ).join("");

    updateSuggestions();
    saveCode();
}

// مزامنة التمرير
codeInput.addEventListener("scroll", function () {
    highlight.scrollTop = codeInput.scrollTop;
    highlight.scrollLeft = codeInput.scrollLeft;

    lineNumbers.scrollTop = codeInput.scrollTop;
});

// حفظ كود كل طالب في المتصفح
const storageKey =
    "codeClassCode:" +
    (sessionStorage.getItem("codeClassStudent") || "guest");

function saveCode() {
    try {
        localStorage.setItem(storageKey, codeInput.value);
    } catch (error) {
        // التخزين غير متاح
    }
}

function loadCode() {
    try {
        return localStorage.getItem(storageKey);
    } catch (error) {
        return null;
    }
}

// تحديث عند الكتابة (يعمل أيضًا مع لوحة مفاتيح الجوال)
codeInput.addEventListener("input", function (event) {
    if (event.data === ">") {
        autoCloseTag();
    }

    updateEditor();
});

// الإكمال التلقائي للوسوم
function autoCloseTag() {
    const start = codeInput.selectionStart;
    const end = codeInput.selectionEnd;

    if (start !== end) return;

    const value = codeInput.value;

    if (value[start - 1] !== ">") return;

    const before = value.substring(0, start);

    const match = before.match(
        /<([a-zA-Z][a-zA-Z0-9-]*)[^<>]*>$/
    );

    if (!match) return;

    const tag = match[1].toLowerCase();

    if (voidTags.includes(tag)) return;

    const closing = `</${tag}>`;
    const after = value.substring(end);

    if (after.startsWith(closing)) return;

    codeInput.value =
        value.substring(0, start) +
        closing +
        after;

    codeInput.setSelectionRange(start, start);

    updateEditor();
}

// اختصارات لوحة المفاتيح
codeInput.addEventListener("keydown", function (event) {

    if (event.key === "Tab") {
        event.preventDefault();

        const start = this.selectionStart;
        const end = this.selectionEnd;

        this.value =
            this.value.substring(0, start) +
            "    " +
            this.value.substring(end);

        this.selectionStart = this.selectionEnd = start + 4;

        updateEditor();
    }
});

// اقتراح الوسوم
function updateSuggestions() {
    const before = codeInput.value.substring(
        0,
        codeInput.selectionStart
    );

    const match = before.match(/<([a-zA-Z]*)$/);

    if (!match || !match[1]) {
        suggestions.innerHTML = "";
        return;
    }

    const search = match[1].toLowerCase();

    const results = tagNames.filter(tag =>
        tag.startsWith(search)
    );

    suggestions.innerHTML = results.map(tag =>
        `<button type="button" data-tag="${tag}">${tag}</button>`
    ).join("");
}

// اختيار اقتراح
suggestions.addEventListener("click", function (event) {
    const button = event.target.closest("[data-tag]");

    if (!button) return;

    const tag = button.dataset.tag;
    const start = codeInput.selectionStart;

    const before = codeInput.value.substring(0, start);
    const after = codeInput.value.substring(start);

    const updated = before.replace(
        /<[a-zA-Z]*$/,
        `<${tag}>`
    );

    codeInput.value = updated + after;

    codeInput.focus();

    const position = updated.length;

    codeInput.setSelectionRange(position, position);

    suggestions.innerHTML = "";

    updateEditor();
});

// تشغيل المعاينة
runBtn.addEventListener("click", function () {
    previewFrame.srcdoc = codeInput.value;
});

// إعادة ضبط المحرر
resetBtn.addEventListener("click", function () {
    const confirmed = confirm(
        "هل تريد إعادة المحرر إلى الكود الافتراضي؟"
    );

    if (!confirmed) return;

    codeInput.value = defaultCode;

    previewFrame.srcdoc = defaultCode;

    updateEditor();
});

// العودة إلى لوحة التحكم
backBtn.addEventListener("click", function () {
    window.location.href = "./index.html";
});

// تشغيل المحرر عند فتح الصفحة
codeInput.value = loadCode() ?? defaultCode;

updateEditor();

previewFrame.srcdoc = codeInput.value;
