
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

// عرض لوحة التحكم
function showDashboard(name) {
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
