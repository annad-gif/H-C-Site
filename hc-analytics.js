/* ============================================================
   Human and Capital – веб-аналитика (Google Analytics 4 + Яндекс Метрика) и согласие на cookies

   Подключается в <head> каждой публичной страницы:
     <script src="/hc-analytics.js" async></script>

   Цели (одинаковые идентификаторы в GA4 и Метрике):
     generate_lead  – отправлена заявка с сайта (hc-crm.js → submitLead)
     vacancy_apply  – отправлен отклик на вакансию (hc-crm.js → submitApplication)
     vacancy_apply_dup – повторный отклик (этот email уже откликался на вакансию)
     form_error     – попытка отправки не прошла; form: contact / vacancy / general / report;
                      reason: consent / name / contact / company / role / email / email_bad / file_* / closed / network / fail
     report_request – отправлен запрос PDF-отчёта (hc-crm.js → submitReport); report, rubric
     click_phone / click_email / click_telegram / click_whatsapp – клики по контактам

   UTM: utm_* из адреса сохраняются в sessionStorage (hc_utm) – hc-crm.js добавляет их
   к источнику заявки, даже если человек перешёл на другую страницу.
   ============================================================ */
(function () {
  "use strict";

  var GA4_ID = "G-2RE32L3X9T";
  var YM_ID = 113714067; // Яндекс Метрика

  // --- Согласие на cookies аналитики ---
  // ЕС, ЕЭЗ, Великобритания, Швейцария (решает /api/geo): GA4 и Метрика грузятся только после «Принять».
  // Остальные страны – как раньше, без баннера. Выбор хранится в localStorage (hc_cookie_consent:
  // granted | denied) и действует для всех стран; изменить – window.hcCookieSettings() (кнопка в политике, раздел 9).
  // До решения вызовы gtag/ym копятся в очередях и уходят, только если скрипты счётчиков загрузятся.
  var CONSENT_KEY = "hc_cookie_consent";

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  if (GA4_ID) {
    gtag("js", new Date());
    gtag("config", GA4_ID);
  }
  if (YM_ID) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = 1 * new Date();
    ym(YM_ID, "init", { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }

  var started = false;
  function start() {
    if (started) return;
    started = true;
    if (GA4_ID) load("https://www.googletagmanager.com/gtag/js?id=" + GA4_ID);
    if (YM_ID) load("https://mc.yandex.ru/metrika/tag.js");
  }

  // Счётчики грузятся после события load: на мобильном интернете ~250 КБ их скриптов
  // иначе конкурируют со шрифтами и первой отрисовкой. Вызовы gtag/ym до этого
  // копятся в очередях dataLayer и ym.a и не теряются.
  function load(src) {
    function add() {
      var s = document.createElement("script");
      s.async = true; s.src = src;
      document.head.appendChild(s);
    }
    if (document.readyState === "complete") add();
    else window.addEventListener("load", add);
  }

  function getChoice() { try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; } }
  function setChoice(v) { try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {} }

  var BANNER_TEXT = {
    ru: { text: "Мы используем cookies аналитики – Google Analytics и Яндекс Метрику с записью действий на странице, – чтобы понимать, как улучшить сайт. Они включатся, только если вы согласитесь.",
          accept: "Принять", decline: "Отклонить", more: "Подробнее", policy: "/privacy.html#cookies", label: "Согласие на cookies" },
    en: { text: "We use analytics cookies – Google Analytics and Yandex Metrica with session replay – to understand how to improve the site. They are only switched on if you agree.",
          accept: "Accept", decline: "Decline", more: "Learn more", policy: "/privacy-en.html#cookies", label: "Cookie consent" },
    uz: { text: "Saytni yaxshilash uchun analitika cookies’laridan – Google Analytics va sahifadagi harakatlarni yozib oluvchi Yandex Metrikadan foydalanamiz. Ular faqat rozilik bersangiz yoqiladi.",
          accept: "Qabul qilish", decline: "Rad etish", more: "Batafsil", policy: "/privacy-uz.html#cookies", label: "Cookies’ga rozilik" }
  };

  function clearAnalyticsCookies() {
    var host = location.hostname, parts = host.split("."), domains = ["", host];
    for (var i = 1; i < parts.length - 1; i++) domains.push("." + parts.slice(i).join("."));
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (!/^(_ga|_gid|_gat|_ym_)/.test(name)) return;   // свои cookies GA4 и Метрики на нашем домене
      domains.forEach(function (d) {
        document.cookie = name + "=; Max-Age=0; path=/" + (d ? "; domain=" + d : "");
      });
    });
  }

  function showBanner() {
    if (!document.body) { document.addEventListener("DOMContentLoaded", showBanner); return; }
    if (document.getElementById("hcCookie")) return;
    var lang = (document.documentElement.lang || "ru").slice(0, 2);
    var T = BANNER_TEXT[lang] || BANNER_TEXT.ru;
    var st = document.createElement("style");
    st.textContent =
      "#hcCookie{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:440px;" +
      "background:#0e0e0d;color:#f6f5f3;border-radius:14px;padding:18px 18px 16px;box-shadow:0 12px 40px rgba(0,0,0,.28);" +
      "font:14px/1.5 Inter,system-ui,sans-serif}" +
      "#hcCookie p{margin:0 0 12px;color:#eceae6}" +
      "#hcCookie a{color:#e0bd5c}" +
      "#hcCookie .hc-ck-row{display:flex;gap:8px;flex-wrap:wrap}" +
      "#hcCookie button{flex:1 1 120px;min-height:40px;border-radius:9px;font:600 14px Inter,system-ui,sans-serif;cursor:pointer;" +
      "border:1px solid #c69a2e;background:transparent;color:#f6f5f3}" +
      "#hcCookie button.hc-ck-yes{background:#c69a2e;color:#0e0e0d}" +
      "#hcCookie button:focus-visible{outline:2px solid #fff;outline-offset:2px}";
    document.head.appendChild(st);
    var box = document.createElement("div");
    box.id = "hcCookie";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", T.label);
    box.innerHTML = "<p>" + T.text + ' <a href="' + T.policy + '">' + T.more + "</a></p>" +
      '<div class="hc-ck-row"><button type="button" class="hc-ck-no">' + T.decline + "</button>" +
      '<button type="button" class="hc-ck-yes">' + T.accept + "</button></div>";
    document.body.appendChild(box);
    box.querySelector(".hc-ck-yes").addEventListener("click", function () {
      setChoice("granted"); box.remove(); start();
    });
    box.querySelector(".hc-ck-no").addEventListener("click", function () {
      setChoice("denied"); box.remove();
      // Счётчики уже работали (согласие давали раньше) – убираем их cookies и перезагружаем без них
      if (started) { clearAnalyticsCookies(); location.reload(); }
    });
  }
  window.hcCookieSettings = showBanner;

  (function decide() {
    var choice = getChoice();
    if (choice === "granted") return start();
    if (choice === "denied") return;
    var geo = null;
    try { geo = sessionStorage.getItem("hc_geo"); } catch (e) {}
    if (geo === "0") return start();
    if (geo === "1") return showBanner();
    fetch("/api/geo", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        try { sessionStorage.setItem("hc_geo", j && j.consent ? "1" : "0"); } catch (e) {}
        if (j && j.consent) showBanner(); else start();
      })
      .catch(function () { showBanner(); });   // не знаем страну – спрашиваем
  })();

  // --- UTM-метки визита (ТЗ раздела «Аналитика», §4.2, §7) ---
  try {
    var q = new URLSearchParams(location.search), utm = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
      var v = (q.get(k) || "").trim().slice(0, 100);
      if (v) utm[k] = v;
    });
    if (Object.keys(utm).length) sessionStorage.setItem("hc_utm", JSON.stringify(utm));
  } catch (e) {}

  // --- цели: hcGoal("generate_lead", { form: "contact" }) ---
  function goal(name, params) {
    try { if (GA4_ID) gtag("event", name, params || {}); } catch (e) {}
    try { if (YM_ID && window.ym) ym(YM_ID, "reachGoal", name, params || {}); } catch (e) {}
  }
  window.hcGoal = goal;

  // --- клики по контактам ---
  var CONTACTS = [
    [/^tel:/i, "click_phone"],
    [/^mailto:/i, "click_email"],
    [/^https?:\/\/(t\.me|telegram\.me)\//i, "click_telegram"],
    [/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i, "click_whatsapp"]
  ];
  document.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest("a[href]");
    if (!a) return;
    var href = a.getAttribute("href") || "";
    for (var i = 0; i < CONTACTS.length; i++) {
      if (CONTACTS[i][0].test(href)) { goal(CONTACTS[i][1], { link_url: href }); return; }
    }
  }, true);
})();
