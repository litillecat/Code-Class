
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

// وضع التحدي
const studentKey =
    sessionStorage.getItem("codeClassStudent") || "guest";

const attempt =
    new URLSearchParams(location.search).has("challenge")
        ? getAttempt(studentKey)
        : null;

// الكود الافتراضي
let defaultCode = `<!DOCTYPE html>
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
    "codeClassCode:" + studentKey +
    (attempt ? ":" + attempt.day : "");

// التحدي يبدأ بصفحة فارغة
if (attempt) {
    defaultCode = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>تحدي اليوم</title>
</head>
<body>

</body>
</html>`;
}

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

// اختصارات الأستاذ: كل وسوم HTML
const shortcutGroups = {
    "هيكل الصفحة": "!DOCTYPE html head title base link meta style body",
    "الأقسام": "header nav main section article aside footer h1 h2 h3 h4 h5 h6 hgroup address search div",
    "النصوص": "p span a br hr strong em b i u s mark small sub sup blockquote q cite abbr dfn code pre kbd samp var time data del ins bdi bdo wbr ruby rt rp",
    "القوائم": "ul ol li dl dt dd menu",
    "الجداول": "table caption thead tbody tfoot tr th td colgroup col",
    "النماذج": "form label input textarea button select option optgroup datalist fieldset legend output progress meter",
    "الوسائط": "img picture source figure figcaption audio video track iframe embed object map area svg math canvas",
    "أخرى": "details summary dialog script noscript template slot"
};

// وسوم لها خصائص أساسية (| تحدد مكان المؤشر)
const snippets = {
    "!DOCTYPE": "<!DOCTYPE html>|",
    a: '<a href="|"></a>',
    img: '<img src="|" alt="">',
    link: '<link rel="stylesheet" href="|">',
    meta: '<meta charset="UTF-8">|',
    base: '<base href="|">',
    input: '<input type="text|">',
    source: '<source src="|">',
    track: '<track src="|">',
    embed: '<embed src="|">',
    iframe: '<iframe src="|"></iframe>',
    object: '<object data="|"></object>',
    audio: '<audio src="|" controls></audio>',
    video: '<video src="|" controls></video>'
};

function insertShortcut(tag) {
    const start = codeInput.selectionStart;
    const end = codeInput.selectionEnd;
    const selected = codeInput.value.substring(start, end);

    const template = snippets[tag] ||
        (voidTags.includes(tag) ? `<${tag}>|` : `<${tag}>|</${tag}>`);

    const [first, last] = template.split("|");

    // النص المحدد يدخل بين وسم الفتح والإغلاق
    const keep = last.startsWith("</");
    const text = keep ? first + selected + last : first + last;

    codeInput.setRangeText(text, start, end, "end");

    const cursor = start + first.length + (keep ? selected.length : 0);

    codeInput.focus();
    codeInput.setSelectionRange(cursor, cursor);

    updateEditor();
}

const shortcuts = document.getElementById("shortcuts");

if (sessionStorage.getItem("codeClassStudent") === "استاذ") {
    shortcuts.hidden = false;

    shortcuts.innerHTML = Object.entries(shortcutGroups)
        .map(([title, tags]) => `
            <h3>${title}</h3>
            <div dir="ltr">${tags.split(" ").map(tag =>
                `<button type="button" data-tag="${tag}">&lt;${tag}&gt;</button>`
            ).join("")}</div>`
        ).join("");
}

shortcuts.addEventListener("click", function (event) {
    const button = event.target.closest("[data-tag]");

    if (button) insertShortcut(button.dataset.tag);
});

// شريط التحدي
if (attempt) {
    const challenge = challengeFor(attempt.day);
    const state = document.getElementById("challengeState");
    const submitBtn = document.getElementById("submitBtn");
    let done = attempt.done;
    let message = "";

    document.getElementById("challengeBar").hidden = false;
    document.getElementById("challengeTitle").textContent = "🏆 " + challenge.title;
    document.getElementById("challengeTask").textContent = challenge.task;

    const tick = () => {
        const over = timeLeft(attempt) === "00:00:00";

        submitBtn.hidden = done || over;
        state.textContent = done
            ? "✅ أحسنت! أنجزت التحدي."
            : over
                ? "⌛ انتهى الوقت."
                : "⏱ " + timeLeft(attempt) + message;
    };

    submitBtn.addEventListener("click", async () => {
        submitBtn.disabled = true;

        try {
            await submit();
        } catch (error) {
            message = " — تعذر الاتصال، اضغط تسليم مرة ثانية";
            tick();
        }

        submitBtn.disabled = false;
    });

    async function submit() {
        await sync();

        const latest = getAttempt(studentKey);

        if (!latest || latest.done || timeLeft(latest) === "00:00:00") return tick();

        const missing = missingTags(codeInput.value, challenge.rules);

        previewFrame.srcdoc = codeInput.value;

        if (missing.length) {
            message = " — ينقصك: " + missing.join("، ");
        } else {
            const progress = await addLevel(studentKey, true);
            done = true;
            await save("challenge", studentKey, { ...latest, done: true });
            alert("مبروك! صار مستواك " + progress.level);
        }

        tick();
    }

    tick();
    setInterval(tick, 1000);
}

// تشغيل المحرر عند فتح الصفحة
codeInput.value = loadCode() ?? defaultCode;

updateEditor();

previewFrame.srcdoc = codeInput.value;
