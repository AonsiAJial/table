<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>تسجيل الدخول — منظومة الجداول المدرسية وإدارة الأشغال</title>
  <style>
    :root {
      --primary: #1e3a8a;
      --primary-hover: #1d4ed8;
      --primary-light: #eff6ff;
      --accent: #0f766e;
      --danger: #b91c1c;
      --danger-light: #fef2f2;
      --text: #0f172a;
      --muted: #475569;
      --border: #cbd5e1;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: "Segoe UI", Tahoma, Arial, sans-serif;
      min-height: 100vh;
      background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #0f766e 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      color: var(--text);
    }
    .login-card {
      background: #ffffff;
      border-radius: 18px;
      max-width: 430px;
      width: 100%;
      padding: 36px 30px;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.38);
      text-align: center;
    }
    .login-icon {
      width: 66px;
      height: 66px;
      background: var(--primary-light);
      color: var(--primary);
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 2rem;
      margin-bottom: 16px;
    }
    .login-title {
      font-size: 1.38rem;
      font-weight: 700;
      margin-bottom: 6px;
      color: var(--text);
    }
    .login-subtitle {
      font-size: 0.92rem;
      color: var(--muted);
      margin-bottom: 22px;
    }
    .login-input {
      width: 100%;
      padding: 12px 14px;
      border: 1.5px solid var(--border);
      border-radius: 10px;
      font-size: 1rem;
      text-align: center;
      font-family: inherit;
      margin-bottom: 12px;
      direction: ltr;
    }
    .login-input:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(29, 78, 216, 0.16);
    }
    .login-error {
      color: var(--danger);
      background: var(--danger-light);
      border: 1px solid #fecaca;
      border-radius: 8px;
      padding: 9px 12px;
      font-size: 0.86rem;
      font-weight: 600;
      margin-bottom: 14px;
      display: none;
    }
    .btn-login {
      width: 100%;
      border: none;
      border-radius: 10px;
      padding: 12px 16px;
      font-size: 1rem;
      font-weight: 700;
      cursor: pointer;
      background: var(--primary);
      color: #ffffff;
      font-family: inherit;
      transition: background 0.18s ease;
    }
    .btn-login:hover {
      background: var(--primary-hover);
    }
    .login-footer {
      margin-top: 16px;
      font-size: 0.8rem;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <div class="login-card">
    <div class="login-icon">🔐</div>
    <div class="login-title">منظومة الجداول وإدارة الأشغال</div>
    <div class="login-subtitle">صفحة الدخول الآمن — أدخل كلمة السر للانتقال إلى النظام</div>
    <form onsubmit="handleLogin(event)">
      <input
        type="password"
        id="secret-password"
        class="login-input"
        placeholder="أدخل كلمة السر..."
        autocomplete="current-password"
        required
      />
      <div id="login-error" class="login-error">❌ كلمة السر غير صحيحة، يرجى التحقق والمحاولة مرة أخرى.</div>
      <button type="submit" class="btn-login">دخول إلى الموقع</button>
    </form>
    <div class="login-footer">البرنامج الدراسي المعتمد 2026–2027</div>
  </div>

  <script>
    const ACCESS_PASS = "Aonsi2027";
    const AUTH_SESSION_KEY = "school_ashghal_auth_ok";
    const TARGET_PAGE = "dashboard.html";

    // إذا كان المستخدم مسجلاً دخوله مسبقاً في الجلسة الحالية، ينتقل مباشرة إلى صفحة النظام
    try {
      if (sessionStorage.getItem(AUTH_SESSION_KEY) === "1") {
        window.location.replace(TARGET_PAGE);
      }
    } catch (e) {}

    window.addEventListener("DOMContentLoaded", () => {
      const inp = document.getElementById("secret-password");
      if (inp) inp.focus();
    });

    function handleLogin(e) {
      e.preventDefault();
      const input = document.getElementById("secret-password");
      const err = document.getElementById("login-error");
      if (input.value === ACCESS_PASS) {
        try { sessionStorage.setItem(AUTH_SESSION_KEY, "1"); } catch (ex) {}
        err.style.display = "none";
        window.location.href = TARGET_PAGE;
      } else {
        err.style.display = "block";
        input.value = "";
        input.focus();
      }
    }
  </script>
</body>
</html>
