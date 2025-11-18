// login.js
// Handles simple localStorage-based login

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  if (!form) return;

  const nameInput = document.getElementById("name");
  const phoneInput = document.getElementById("phone");

  // If already logged in, pre-fill fields
  const existingName = localStorage.getItem("userName");
  const existingPhone = localStorage.getItem("userPhone");
  if (existingName) nameInput.value = existingName;
  if (existingPhone) phoneInput.value = existingPhone;

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();

    if (!name || !phone) {
      window.KR.showToast("Please enter both name and phone number.", "error");
      return;
    }

    // Basic phone validation
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      window.KR.showToast("Please enter a valid phone number.", "error");
      return;
    }

    localStorage.setItem("userName", name);
    localStorage.setItem("userPhone", digits);

    window.KR.showToast("Login successful. Redirecting to dashboard...");

    setTimeout(() => {
      window.location.href = "dashboard.html";
    }, 400);
  });
});
