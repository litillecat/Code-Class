
"use strict";

const homeScreen = document.getElementById("homeScreen");
const dashboard = document.getElementById("dashboard");

const student = document.getElementById("student");
const start = document.getElementById("start");
const studentName = document.getElementById("studentName");

const backButton = document.getElementById("backButton");
const openEditor = document.getElementById("openEditor");

const students = [
    "محمد",
    "طالب تجريبي 1",
    "طالب تجريبي 2"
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

// تسجيل الدخول
start.addEventListener("click", () => {
    if (!student.value) {
        alert("فضلاً اختر اسمك أولاً");
        return;
    }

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
});

// استعادة جلسة الطالب
const savedStudent = sessionStorage.getItem("codeClassStudent");

if (savedStudent && students.includes(savedStudent)) {
    student.value = savedStudent;
    showDashboard(savedStudent);
}
