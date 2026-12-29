(function () {
  const pages = [
    { href: "arenda.html", id: "arenda", label: "Аренда квартиры" },
    { href: "samozanyatiy.html", id: "samozanyatiy", label: "Самозанятый (НПД)" },
    { href: "dkp-auto.html", id: "dkp-auto", label: "Авто (ДКП)" },
    { href: "raspiska.html", id: "raspiska", label: "Расписка" },
    { href: "akt.html", id: "akt", label: "Акт работ" },
    { href: "svoy-shablon.html", id: "svoy-shablon", label: "Свой документ" },
  ];

  function currentPage() {
    return document.body.getAttribute("data-page") || "";
  }

  function navLinks(active) {
    return pages
      .map(function (page) {
        const cls = page.id === active ? "nav-link is-active" : "nav-link";
        return '<a class="' + cls + '" href="' + page.href + '">' + page.label + "</a>";
      })
      .join("");
  }

  function renderHeader() {
    const mount = document.getElementById("site-header");
    if (!mount) return;
    const active = currentPage();
    mount.innerHTML =
      '<header class="site-header no-print sticky top-0 z-40">' +
      '<div class="max-w-7xl mx-auto px-4 sm:px-6">' +
      '<div class="h-16 flex items-center justify-between gap-4">' +
      '<a href="index.html" class="flex items-center gap-2.5 shrink-0">' +
      '<span class="brand-mark">БП</span>' +
      '<span class="font-semibold tracking-tight text-[17px]">БланкПро</span>' +
      "</a>" +
      '<nav class="hidden 2xl:flex items-center gap-1">' +
      navLinks(active) +
      "</nav>" +
      '<div class="flex items-center gap-2">' +
      '<button type="button" id="menu-toggle" class="2xl:hidden inline-flex items-center justify-center w-10 h-10 border border-slate-200 rounded-lg" aria-label="Открыть меню">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
      "</button>" +
      "</div></div>" +
      '<nav id="mobile-nav" class="2xl:hidden hidden pb-4 flex-col gap-1">' +
      navLinks(active) +
      '<a class="nav-link" href="privacy.html">Конфиденциальность</a>' +
      "</nav></div></header>";

    const toggle = document.getElementById("menu-toggle");
    const mobile = document.getElementById("mobile-nav");
    if (toggle && mobile) {
      toggle.addEventListener("click", function () {
        mobile.classList.toggle("hidden");
        mobile.classList.toggle("flex");
      });
    }
  }

  function renderFooter() {
    const mount = document.getElementById("site-footer");
    if (!mount) return;
    mount.innerHTML =
      '<footer class="site-footer no-print border-t border-slate-200 bg-white mt-16">' +
      '<div class="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">' +
      "<div>" +
      '<div class="font-semibold">БланкПро</div>' +
      '<p class="text-sm text-slate-500 mt-1">© 2026 БланкПро. Все права защищены.</p>' +
      "</div>" +
      '<div class="flex flex-wrap gap-x-5 gap-y-2 text-sm">' +
      '<a class="text-slate-600 hover:text-slate-900" href="index.html">Главная</a>' +
      '<a class="text-slate-600 hover:text-slate-900" href="privacy.html">Политика конфиденциальности</a>' +
      "</div></div></footer>";
  }

   document.addEventListener("DOMContentLoaded", function () {
    renderHeader();
    renderFooter();

    // Яндекс Метрика
    (function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
    m[i].l=1*new Date();
    for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
    k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})
    (window, document, 'script', 'https://yandex.ru', 'ym');

    ym(116251045, 'init', {
      ssr: true,
      webvisor: true,
      clickmap: true,
      ecommerce: "dataLayer",
      referrer: document.referrer,
      url: location.href,
      accurateTrackBounce: true,
      trackLinks: true
    });
  });
})();
