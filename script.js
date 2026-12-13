
"use strict";

const homeScreen = document.getElementById("homeScreen");
const dashboard = document.getElementById("dashboard");

const student = document.getElementById("student");
const start = document.getElementById("start");
const studentName = document.getElementById("studentName");

const backButton = document.getElementById("backButton");
const openEditor = document.getElementById("openEditor");

const TEACHER = "استاذ";

// بصمة رمز الأستاذ (الرمز نفسه غير مكتوب هنا)
const TEACHER_PIN_HASH =
    "87372fa97d92ff606ae9b12b2753605129ff27c4efa7aad9d327b8c6f9721fd9";

const pin = document.getElementById("pin");

const students = [
    "محمد",
    "طالب تجريبي 1",
    "طالب تجريبي 2",
    TEACHER
];

// إضافة الطلاب إلى القائمة
students.forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    student.appendChild(option);
});

const challengeBox = document.getElementById("challengeBox");
const teacherBox = document.getElementById("teacherBox");
const challengeButton = document.getElementById("challengeButton");
const command = document.getElementById("command");
const studentList = document.getElementById("studentList");
const commandMessage = document.getElementById("commandMessage");

let currentName = "";

// المستوى وحالة تحدي اليوم
function renderDashboard() {
    const progress = getProgress(currentName);

    document.getElementById("levelCount").textContent = progress.level;
    document.getElementById("completedCount").textContent = progress.completed;

    const isTeacher = currentName === TEACHER;

    teacherBox.classList.toggle("hidden", !isTeacher);
    challengeBox.classList.toggle("hidden", isTeacher);

    if (isTeacher) return;

    const attempt = getAttempt(currentName);
    const challenge = challengeFor(attempt ? attempt.day : todayKey());
    const state = document.getElementById("challengeState");

    document.getElementById("challengeTitle").textContent = challenge.title;
    document.getElementById("challengeTask").textContent = challenge.task;

    const running = attempt && !attempt.done && timeLeft(attempt) !== "00:00:00";

    challengeButton.classList.toggle("hidden", Boolean(attempt) && !running);
    challengeButton.textContent = running ? "أكمل التحدي ←" : "ابدأ التحدي ←";

    if (!attempt) {
        state.textContent = "يبدأ الوقت عند الضغط على الزر.";
    } else if (attempt.done) {
        state.textContent = "✅ أنجزت تحدي اليوم. تعال بكرة لتحدي جديد.";
    } else if (running) {
        state.textContent = "⏱ الوقت المتبقي: " + timeLeft(attempt);
    } else {
        state.textContent = "⌛ انتهى وقت تحدي اليوم. حاول بكرة.";
    }
}

setInterval(() => {
    if (currentName) renderDashboard();
}, 1000);

challengeButton.addEventListener("click", async () => {
    challengeButton.disabled = true;

    try {
        await startAttempt(currentName);

        const attempt = getAttempt(currentName);

        if (!attempt.done && timeLeft(attempt) !== "00:00:00") {
            window.location.href = "editor.html?challenge=1";
        } else {
            renderDashboard();
        }
    } catch (error) {
        alert("تعذر الاتصال، تأكد من الإنترنت وحاول مرة ثانية");
    }

    challengeButton.disabled = false;
});

// جلب المستويات من القاعدة وتحديث الشاشة
let lastData = "";

async function refresh(force) {
    const status = document.querySelector(".status");

    try {
        await sync();
    } catch (error) {
        status.textContent = "● لا يوجد اتصال";
        return;
    }

    status.textContent = "● النظام جاهز";

    const data = JSON.stringify(cloud);

    if (currentName && (force || data !== lastData)) {
        lastData = data;
        renderStudentList();
        renderDashboard();
    }
}

setInterval(() => {
    if (currentName) refresh(false);
}, 5000);

// أمر الأستاذ /lvl
function renderStudentList() {
    studentList.innerHTML = "";

    if (!command.value.trim().toLowerCase().startsWith("/lvl")) return;

    students.forEach(name => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = `${name} — مستوى ${getProgress(name).level} ➕`;

        button.addEventListener("click", async () => {
            button.disabled = true;

            try {
                const progress = await addLevel(name, false);

                commandMessage.textContent =
                    `تم رفع مستوى ${name} إلى ${progress.level}`;
            } catch (error) {
                commandMessage.textContent = "تعذر الحفظ، حاول مرة ثانية";
            }

            renderStudentList();
            renderDashboard();
        });

        studentList.appendChild(button);
    });
}

command.addEventListener("input", () => {
    commandMessage.textContent = "";
    renderStudentList();
});

// عرض لوحة التحكم
function showDashboard(name) {
    currentName = name;
    command.value = "";
    commandMessage.textContent = "";
    renderStudentList();
    renderDashboard();
    refresh(true);

    studentName.textContent = name;

    homeScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");
}

// التحقق من رمز الأستاذ (يقبل الأرقام العربية والإنجليزية)
async function checkPin(value) {
    const digits = value.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));

    const buffer = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(digits)
    );

    const hash = Array.from(new Uint8Array(buffer))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");

    return hash === TEACHER_PIN_HASH;
}

// إظهار خانة الرمز عند اختيار الأستاذ
student.addEventListener("change", () => {
    pin.value = "";
    pin.classList.toggle("hidden", student.value !== TEACHER);
});

pin.addEventListener("keydown", event => {
    if (event.key === "Enter") start.click();
});

// تسجيل الدخول
start.addEventListener("click", async () => {
    if (!student.value) {
        alert("فضلاً اختر اسمك أولاً");
        return;
    }

    if (student.value === TEACHER && !(await checkPin(pin.value))) {
        alert("الرمز غير صحيح");
        pin.value = "";
        return;
    }

    pin.value = "";
    pin.classList.add("hidden");

    sessionStorage.setItem("codeClassStudent", student.value);

    showDashboard(student.value);
});

// فتح محرر HTML مباشرة
openEditor.addEventListener("click", () => {
    window.location.href = "editor.html";
});

// تسجيل الخروج
backButton.addEventListener("click", () => {
    sessionStorage.removeItem("codeClassStudent");
    currentName = "";

    dashboard.classList.add("hidden");
    homeScreen.classList.remove("hidden");

    student.value = "";
    pin.value = "";
    pin.classList.add("hidden");
});

// استعادة جلسة الطالب
const savedStudent = sessionStorage.getItem("codeClassStudent");

if (savedStudent && students.includes(savedStudent)) {
    student.value = savedStudent;
    showDashboard(savedStudent);
}
