(function applySavedTheme() {
  if (localStorage.getItem("theme") !== "light") {
    document.documentElement.classList.add("dark");
  }
})();

function initLoader() {
  const loader = document.getElementById("pageLoader");
  if (!loader) return;
  const hide = () => loader.classList.add("hidden");
  window.addEventListener("load", hide);
  setTimeout(hide, 2200);
}

function initThemeToggle() {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  const setIcon = () =>
    (btn.textContent = document.documentElement.classList.contains("dark")
      ? "☀️"
      : "🌙");
  setIcon();
  btn.addEventListener("click", () => {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
    setIcon();
  });
}

function initScrollTop() {
  const btn = document.getElementById("scrollTopBtn");
  if (!btn) return;
  window.addEventListener("scroll", () => {
    btn.style.display = window.scrollY > 300 ? "block" : "none";
  });
  btn.addEventListener("click", () =>
    window.scrollTo({ top: 0, behavior: "smooth" })
  );
}

function placeholderImage(ev, w = 640, h = 360) {
  const cat = EVENT_CATEGORIES[ev.category];
  const svg = `
    <svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>
      <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0' stop-color='${cat.color}'/>
        <stop offset='1' stop-color='#111827'/>
      </linearGradient></defs>
      <rect width='100%' height='100%' fill='url(#g)'/>
      <text x='50%' y='42%' font-size='96' text-anchor='middle'>${cat.icon}</text>
      <text x='50%' y='68%' font-size='30' fill='#fff' font-family='Cairo, sans-serif'
            text-anchor='middle' direction='rtl'>${ev.title}</text>
    </svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.trim());
}

function eventCardHTML(ev, index = 0) {
  const cat = EVENT_CATEGORIES[ev.category];
  const isToday = ev.date === new Date().toISOString().slice(0, 10);
  return `
    <div class="col-12 col-sm-6 col-lg-4 mb-4 event-item reveal"
         style="transition-delay:${(index % 3) * 90}ms"
         data-category="${ev.category}" data-date="${ev.date}"
         data-location="${ev.location}" data-title="${ev.title}">
      <div class="card event-card position-relative h-100">
        ${isToday ? '<span class="today-ribbon">🔥 الحدث اليوم</span>' : ""}
        <div class="card-img-wrap">
          <img src="${unsplash(ev.imgId)}" class="card-img-top" alt="${ev.title}" loading="lazy"
               data-fallback="${placeholderImage(ev)}"
               onerror="this.onerror=null;this.src=this.dataset.fallback">
          <span class="badge cat-badge bg-${cat.badge}">${cat.icon} ${cat.label}</span>
        </div>
        <div class="card-body d-flex flex-column">
          <h5 class="card-title">${ev.title}</h5>
          <p class="text-muted small mb-1">📅 ${formatEventDate(ev.date)}</p>
          <p class="text-muted small mb-2">📍 ${ev.location}</p>
          <p class="card-text flex-grow-1">${ev.short}</p>
          <a href="event.html?id=${ev.id}" class="btn btn-brand mt-2">
            التفاصيل <span aria-hidden="true">←</span>
          </a>
        </div>
      </div>
    </div>`;
}

function renderHome() {
  const latest = document.getElementById("latestEvents");
  if (latest) {
    latest.innerHTML = EVENTS.slice(0, 6)
      .map((ev, i) => eventCardHTML(ev, i))
      .join("");
  }

  const inner = document.getElementById("featuredCarouselInner");
  if (inner) {
    inner.innerHTML = EVENTS.filter((e) => e.featured)
      .map((ev, i) => {
        const cat = EVENT_CATEGORIES[ev.category];
        return `
        <div class="carousel-item ${i === 0 ? "active" : ""}">
          <div class="carousel-media">
            <img src="${unsplash(ev.imgId, 1200, 460)}" class="d-block w-100" alt="${ev.title}"
                 data-fallback="${placeholderImage(ev, 1200, 460)}"
                 onerror="this.onerror=null;this.src=this.dataset.fallback">
          </div>
          <div class="carousel-caption text-end">
            <span class="badge bg-${cat.badge} mb-2">${cat.icon} ${cat.label}</span>
            <h3>${ev.title}</h3>
            <p class="mb-2">📅 ${formatEventDate(ev.date)} — 📍 ${ev.location}</p>
            <a href="event.html?id=${ev.id}" class="btn btn-light btn-sm">عرض التفاصيل</a>
          </div>
        </div>`;
      })
      .join("");
  }
}

function animateCounter(el) {
  const target = Number(el.dataset.count);
  const start = performance.now();
  (function step(now) {
    const p = Math.min((now - start) / 1400, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString("ar-EG");
    if (p < 1) requestAnimationFrame(step);
  })(start);
}

function renderEventsPage() {
  const grid = document.getElementById("eventsGrid");
  if (!grid) return;
  grid.innerHTML = EVENTS.map(eventCardHTML).join("");

  const searchInput = document.getElementById("searchInput");
  const catSelect = document.getElementById("categoryFilter");
  const dateInput = document.getElementById("dateFilter");
  const locSelect = document.getElementById("locationFilter");
  const emptyMsg = document.getElementById("noResults");

  [...new Set(EVENTS.map((e) => e.location))].forEach((loc) => {
    locSelect.add(new Option(loc, loc));
  });

  const savedCat = localStorage.getItem("preferredCategory");
  if (savedCat) catSelect.value = savedCat;
  const urlCat = new URLSearchParams(location.search).get("cat");
  if (urlCat && EVENT_CATEGORIES[urlCat]) catSelect.value = urlCat;

  function applyFilters() {
    const q = searchInput.value.trim().toLowerCase();
    const cat = catSelect.value;
    const date = dateInput.value;
    const loc = locSelect.value;
    let visible = 0;

    document.querySelectorAll(".event-item").forEach((item) => {
      const show =
        item.dataset.title.toLowerCase().includes(q) &&
        (!cat || item.dataset.category === cat) &&
        (!date || item.dataset.date === date) &&
        (!loc || item.dataset.location === loc);
      item.style.display = show ? "" : "none";
      if (show) visible++;
    });

    emptyMsg.classList.toggle("d-none", visible !== 0);
    localStorage.setItem("preferredCategory", cat);
  }

  [searchInput, catSelect, dateInput, locSelect].forEach((el) =>
    el.addEventListener("input", applyFilters)
  );
  applyFilters();
}

function renderEventDetail() {
  const wrap = document.getElementById("eventDetail");
  if (!wrap) return;

  const ev = getEventById(new URLSearchParams(location.search).get("id"));
  if (!ev) {
    wrap.innerHTML =
      '<div class="alert alert-warning">الفعالية غير موجودة. <a href="events.html">عودة لكل الفعاليات</a></div>';
    return;
  }

  const cat = EVENT_CATEGORIES[ev.category];
  document.title = ev.title + " — دليل فعاليات الجامعة";

  wrap.innerHTML = `
    <div class="row g-4">
      <div class="col-lg-7">
        <img id="mainGalleryImg" src="${unsplash(ev.imgId, 900, 500)}" class="img-fluid rounded mb-3 w-100 detail-hero-img"
             alt="${ev.title}" data-fallback="${placeholderImage(ev, 900, 500)}"
             onerror="this.onerror=null;this.src=this.dataset.fallback">
        <div class="row g-2">
          ${getGallery(ev)
            .map(
              (id) =>
                `<div class="col-4"><img src="${unsplash(id, 300, 220)}" class="gallery-thumb"
                   alt="صورة من الفعالية" data-full="${unsplash(id, 900, 500)}"
                   data-fallback="${placeholderImage(ev, 300, 220)}"
                   onerror="this.onerror=null;this.src=this.dataset.fallback"></div>`
            )
            .join("")}
        </div>
      </div>
      <div class="col-lg-5">
        <span class="badge bg-${cat.badge} mb-2">${cat.icon} ${cat.label}</span>
        <h1 class="h3">${ev.title}</h1>
        <p class="text-muted mb-1">📅 ${formatEventDate(ev.date)}</p>
        <p class="text-muted mb-3">📍 ${ev.location}</p>
        <p>${ev.description}</p>
        <div class="d-flex gap-2 flex-wrap mb-3">
          <button class="btn btn-brand" data-bs-toggle="modal" data-bs-target="#bookingModal">احجز مكانك</button>
          <a class="btn btn-outline-secondary" id="calendarBtn" href="#">أضف للتقويم</a>
          <button class="btn btn-outline-secondary" id="shareBtn">شارك</button>
        </div>
        <img class="static-map" alt="خريطة الموقع"
             src="${placeholderImage({ title: ev.location, category: ev.category }, 600, 260)}">
      </div>
    </div>
    <h2 class="h4 mt-5 mb-3">فعاليات ذات صلة</h2>
    <div class="row" id="relatedEvents"></div>`;

  const related = EVENTS.filter(
    (e) => e.category === ev.category && e.id !== ev.id
  ).slice(0, 3);
  document.getElementById("relatedEvents").innerHTML = related.length
    ? related.map(eventCardHTML).join("")
    : '<p class="text-muted">لا توجد فعاليات مشابهة حاليًا.</p>';

  document.querySelectorAll(".gallery-thumb").forEach((thumb) => {
    thumb.addEventListener("click", () => {
      document.getElementById("mainGalleryImg").src = thumb.dataset.full;
    });
  });

  document.getElementById("calendarBtn").addEventListener("click", (e) => {
    e.preventDefault();
    const ics = `BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:${ev.title}\nDTSTART:${ev.date.replace(
      /-/g,
      ""
    )}\nLOCATION:${ev.location}\nEND:VEVENT\nEND:VCALENDAR`;
    const a = document.createElement("a");
    a.href = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
    a.download = ev.title + ".ics";
    a.click();
  });

  document.getElementById("shareBtn").addEventListener("click", async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: ev.title, url: location.href });
      } catch (_) {}
    } else {
      navigator.clipboard.writeText(location.href);
      alert("تم نسخ رابط الفعالية!");
    }
  });
}

function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const alertBox = document.getElementById("formAlert");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    let error = "";
    if (!name || !email || !message) error = "يرجى تعبئة جميع الحقول المطلوبة.";
    else if (!emailOk) error = "صيغة البريد الإلكتروني غير صحيحة.";

    alertBox.className = "alert " + (error ? "alert-danger" : "alert-success");
    alertBox.textContent = error
      ? "⚠️ " + error
      : "✅ تم إرسال رسالتك بنجاح، شكرًا لتواصلك!";
    if (!error) form.reset();
    alertBox.classList.remove("d-none");
  });
}

function checkReveals() {
  const trigger = window.innerHeight * 0.9;
  document.querySelectorAll(".reveal:not(.in-view)").forEach((el) => {
    if (el.getBoundingClientRect().top < trigger) {
      el.classList.add("in-view");
      el.querySelectorAll("[data-count]").forEach(animateCounter);
    }
  });
}

function initReveals() {
  document
    .querySelectorAll("main section")
    .forEach((el) => el.classList.add("reveal"));
  checkReveals();
  window.addEventListener("scroll", checkReveals, { passive: true });
  window.addEventListener("resize", checkReveals);
}

function initNavbarScroll() {
  const nav = document.querySelector(".navbar");
  if (!nav) return;
  const onScroll = () =>
    nav.classList.toggle("navbar-scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll);
}

document.addEventListener("DOMContentLoaded", () => {
  initLoader();
  initThemeToggle();
  initScrollTop();
  renderHome();
  renderEventsPage();
  renderEventDetail();
  initContactForm();
  initReveals();
  initNavbarScroll();
});
