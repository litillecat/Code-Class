"use strict";

// مدة التحدي: ساعة ونصف
const CHALLENGE_DURATION = 90 * 60 * 1000;

// كل تحدٍ: العنوان، المطلوب، ثم الوسوم وأقل عدد لكل منها
const challenges = [
    ["بطاقة تعريف", "عنوان رئيسي باسمك وفقرة تعرّف فيها بنفسك.", { h1: 1, p: 1 }],
    ["هواياتي", "عنوان وقائمة نقطية فيها 3 هوايات.", { h1: 1, ul: 1, li: 3 }],
    ["ترتيب يومي", "عنوان وقائمة مرقمة فيها 4 خطوات من يومك.", { h2: 1, ol: 1, li: 4 }],
    ["رابط مفضل", "عنوان وفقرة ورابط لموقع تحبه.", { h1: 1, p: 1, "a[href^='http']": 1 }],
    ["جدول الحصص", "جدول فيه صف عناوين وصفين على الأقل.", { table: 1, tr: 3, th: 2, td: 4 }],
    ["نموذج تسجيل", "نموذج فيه خانتين وعنوان لكل خانة وزر.", { form: 1, label: 2, input: 2, button: 1 }],
    ["صفحة مقسمة", "رأس وقسم رئيسي وتذييل.", { header: 1, main: 1, footer: 1, h1: 1 }],
    ["معرض صور", "عنوان وصورتين، كل صورة لها وصف alt.", { h1: 1, "img[src]:not([src=''])[alt]:not([alt=''])": 2 }],
    ["قائمة تنقل", "شريط nav فيه 3 روابط.", { nav: 1, "nav a[href]": 3 }],
    ["مقال قصير", "مقال فيه عنوان وفقرتين وكلمة مهمة وكلمة مائلة.", { article: 1, h2: 1, p: 2, strong: 1, em: 1 }],
    ["سؤال وجواب", "سؤالين يظهر جوابهما عند الضغط.", { details: 2, summary: 2 }],
    ["وصفة أكلة", "عنوان وقائمة مكونات وقائمة خطوات.", { h1: 1, h2: 2, "ul li": 3, "ol li": 3 }],
    ["اقتباس", "اقتباس وتحته خط فاصل وفقرة تشرحه.", { blockquote: 1, hr: 1, p: 1 }],
    ["استبيان", "قائمة اختيار فيها 3 خيارات ومربع كتابة وزر.", { select: 1, option: 3, textarea: 1, button: 1 }]
];

function todayKey() {
    const now = new Date();

    return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
        .map(part => String(part).padStart(2, "0"))
        .join("-");
}

function challengeFor(day) {
    const index = Math.floor(Date.parse(day) / 86400000) % challenges.length;
    const [title, task, rules] = challenges[index];

    return { title, task, rules };
}

// قاعدة البيانات المشتركة بين كل الأجهزة
const DATABASE_URL =
    "https://code-class-9b432-default-rtdb.europe-west1.firebasedatabase.app";

// نسخة محلية من آخر بيانات وصلت من القاعدة
let cloud = readCache();

function readCache() {
    try {
        const saved = JSON.parse(localStorage.getItem("codeClassCloud"));
        if (saved) return saved;
    } catch (error) {
        // التخزين غير متاح
    }

    return { progress: {}, challenge: {} };
}

function saveCache() {
    try {
        localStorage.setItem("codeClassCloud", JSON.stringify(cloud));
    } catch (error) {
        // التخزين غير متاح
    }
}

async function request(path, value) {
    const response = await fetch(`${DATABASE_URL}/${path}.json`,
        value === undefined
            ? { cache: "no-store" }
            : { method: "PUT", body: JSON.stringify(value) });

    if (!response.ok) throw new Error("Database " + response.status);

    return response.json();
}

async function sync() {
    const [progress, challenge] = await Promise.all([
        request("progress"),
        request("challenge")
    ]);

    cloud = { progress: progress || {}, challenge: challenge || {} };
    saveCache();
}

async function save(table, name, value) {
    await request(`${table}/${encodeURIComponent(name)}`, value);
    cloud[table][name] = value;
    saveCache();
}

function getProgress(name) {
    return cloud.progress[name] || { level: 1, completed: 0 };
}

async function addLevel(name, challengeDone) {
    await sync();

    const progress = { ...getProgress(name) };

    progress.level += 1;
    if (challengeDone) progress.completed += 1;

    await save("progress", name, progress);

    return progress;
}

// حالة تحدي الطالب (null يعني لم يبدأ تحدي اليوم)
function getAttempt(name) {
    const attempt = cloud.challenge[name];

    if (!attempt) return null;

    const running =
        !attempt.done && Date.now() - attempt.start < CHALLENGE_DURATION;

    return running || attempt.day === todayKey() ? attempt : null;
}

async function startAttempt(name) {
    await sync();

    if (!getAttempt(name)) {
        await save("challenge", name, {
            day: todayKey(),
            start: Date.now(),
            done: false
        });
    }
}

function timeLeft(attempt) {
    const seconds = Math.max(
        0,
        Math.ceil((attempt.start + CHALLENGE_DURATION - Date.now()) / 1000)
    );

    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(part => String(part).padStart(2, "0"))
        .join(":");
}

// يرجع الوسوم الناقصة من الحل
function missingTags(code, rules) {
    const page = new DOMParser().parseFromString(code, "text/html");
    const needsNoText = "img, input, hr, textarea, table, form, select, ul, ol, nav";

    return Object.entries(rules)
        .filter(([selector, count]) =>
            Array.from(page.querySelectorAll(selector)).filter(element =>
                element.matches(needsNoText) || element.textContent.trim()
            ).length < count
        )
        .map(([selector, count]) =>
            `${selector.replace(/(\[|:not).*/, "")} (${count})`
        );
}
