/* Seoul Curator — tabs, search, bottom sheet, KO/EN. No dependencies. */
(function () {
  var DATA = JSON.parse(document.getElementById("sc-data").textContent);
  var items = DATA.items;
  var CATS = ["전체", "잇", "드링크", "컬쳐", "쇼핑", "플레이"];
  var CAT_EN = { "전체": "All", "잇": "Eat", "드링크": "Drink", "컬쳐": "Culture", "쇼핑": "Shop", "플레이": "Play" };
  var UI = {
    ko: { search: "이름, 동네, 키워드로 찾기", updated: "확인", sources: "출처", gmap: "구글맵으로 열기", nmap: "네이버지도로 열기",
          what: "뭔데", addr: "주소", station: "가는 길", hours: "시간", price: "가격", reserve: "예약", tip: "팁", until: "까지",
          empty: "해당하는 곳이 없습니다", about: "큐레이션 기준", updatedFoot: "마지막 확인" },
    en: { search: "Search name, area, keyword", updated: "Verified", sources: "Sources", gmap: "Open in Google Maps", nmap: "Open in Naver Map",
          what: "What", addr: "Address", station: "Getting there", hours: "Hours", price: "Price", reserve: "Booking", tip: "Tip", until: "Until",
          empty: "Nothing matches", about: "How we curate", updatedFoot: "Last verified" }
  };

  var lang = localStorage.getItem("sc-lang") || "ko";
  var activeCat = "전체";
  var query = "";

  var $feed = document.getElementById("feed");
  var $tabs = document.getElementById("tabs");
  var $search = document.getElementById("search");
  var $langBtn = document.getElementById("lang-toggle");
  var $sheet = document.getElementById("sheet");
  var $backdrop = document.getElementById("sheet-backdrop");
  var $sheetInner = document.getElementById("sheet-inner");

  function t(k) { return UI[lang][k]; }
  function pick(obj, base) { return (lang === "en" ? obj[base + "_en"] : obj[base + "_ko"]) || obj[base + "_ko"] || ""; }
  function esc(s) { return String(s || "").replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  function matches(it) {
    if (activeCat !== "전체" && it.category !== activeCat) return false;
    if (!query) return true;
    var hay = [it.name_ko, it.name_en, it.neighborhood_ko, it.neighborhood_en,
               it.tagline_ko, it.tagline_en, (it.tags || []).join(" ")].join(" ").toLowerCase();
    return hay.indexOf(query) !== -1;
  }

  function renderTabs() {
    $tabs.innerHTML = CATS.map(function (c) {
      var n = c === "전체" ? items.length : items.filter(function (i) { return i.category === c; }).length;
      var label = lang === "en" ? CAT_EN[c] : c;
      return '<button class="tab' + (c === activeCat ? " active" : "") + '" data-cat="' + c + '">' +
             esc(label) + '<span class="cnt">' + n + "</span></button>";
    }).join("");
  }

  function cardHTML(it) {
    var name = lang === "en"
      ? esc(it.name_en || it.name_ko)
      : esc(it.name_ko) + (it.name_en ? '<span class="en">' + esc(it.name_en) + "</span>" : "");
    var cat = lang === "en" ? CAT_EN[it.category] : it.category;
    return '<button class="card" data-id="' + esc(it.id) + '">' +
      '<div class="card-meta"><span class="cat">' + esc(cat) + "</span><span>" + esc(pick(it, "neighborhood")) + "</span></div>" +
      '<div class="card-name">' + name + "</div>" +
      '<div class="card-tagline">' + esc(pick(it, "tagline")) + "</div>" +
      '<div class="card-tags">' + (it.tags || []).map(function (g) { return "<span>" + esc(g) + "</span>"; }).join("") + "</div>" +
      "</button>";
  }

  function renderFeed() {
    var list = items.filter(matches);
    if (!list.length) { $feed.innerHTML = '<div class="empty-note">' + t("empty") + "</div>"; return; }
    var html = "";
    if (activeCat === "전체" && !query) {
      CATS.slice(1).forEach(function (c) {
        var group = list.filter(function (i) { return i.category === c; });
        if (!group.length) return;
        html += '<div class="group-label">' + esc(lang === "en" ? CAT_EN[c] : c) + "</div>";
        html += group.map(cardHTML).join("");
      });
    } else {
      html = list.map(cardHTML).join("");
    }
    $feed.innerHTML = html;
  }

  function infoRow(key, valKo, valEn) {
    var main = lang === "en" ? (valEn || valKo) : valKo;
    var sub = lang === "en" ? "" : valEn;
    if (!main) return "";
    return '<div class="info-row"><div class="info-key">' + t(key) + '</div>' +
      '<div class="info-val">' + esc(main) + (sub ? '<span class="sub">' + esc(sub) + "</span>" : "") + "</div></div>";
  }

  function openSheet(it) {
    var i = it.info || {};
    var cat = lang === "en" ? CAT_EN[it.category] : it.category;
    var letter = lang === "en" ? esc(it.letter_en || it.letter_ko) : esc(it.letter_ko);
    var subLetter = lang === "ko" && it.letter_en ? '<div class="sheet-letter-en">' + esc(it.letter_en) + "</div>" : "";
    var endRow = i.end_date ? '<div class="info-row"><div class="info-key">~</div>' +
      '<div class="info-val end-date">' + esc(i.end_date) + " " + t("until") + "</div></div>" : "";
    $sheetInner.innerHTML =
      '<div class="sheet-grab"></div>' +
      '<button class="sheet-close" id="sheet-close" aria-label="close">✕</button>' +
      '<div class="sheet-meta"><span class="cat">' + esc(cat) + "</span> · " + esc(pick(it, "neighborhood")) + "</div>" +
      '<div class="sheet-name">' + esc(lang === "en" ? (it.name_en || it.name_ko) : it.name_ko) + "</div>" +
      '<div class="sheet-name-en">' + esc(lang === "en" ? it.name_ko : (it.name_en || "")) + "</div>" +
      '<div class="sheet-letter">' + letter + "</div>" + subLetter +
      '<div class="info-block">' +
        infoRow("what", i.what_ko, i.what_en) +
        endRow +
        infoRow("addr", i.address_ko, i.address_en) +
        infoRow("station", i.station_ko, i.station_en) +
        infoRow("hours", i.hours_ko, i.hours_en) +
        infoRow("price", i.price_ko, i.price_en) +
        infoRow("reserve", i.reserve_ko, i.reserve_en) +
        infoRow("tip", i.tip_ko, i.tip_en) +
      "</div>" +
      '<div class="map-row">' +
        (it.maps && it.maps.google ? '<a class="map-btn" target="_blank" rel="noopener" href="' + esc(it.maps.google) + '">' + t("gmap") + "</a>" : "") +
        (it.maps && it.maps.naver ? '<a class="map-btn" target="_blank" rel="noopener" href="' + esc(it.maps.naver) + '">' + t("nmap") + "</a>" : "") +
      "</div>" +
      '<div class="sources"><div class="sources-label">' + t("sources") + "</div>" +
        (it.sources || []).map(function (s) {
          return '<a target="_blank" rel="noopener" href="' + esc(s.url) + '">' + esc(s.label) + " ↗</a>";
        }).join("") +
      "</div>" +
      '<div class="verified">' + t("updated") + " " + esc(it.verified_at || DATA.meta.updated) + "</div>";
    $sheet.classList.add("open");
    $backdrop.classList.add("open");
    document.body.style.overflow = "hidden";
    document.getElementById("sheet-close").addEventListener("click", closeSheet);
  }
  function closeSheet() {
    $sheet.classList.remove("open");
    $backdrop.classList.remove("open");
    document.body.style.overflow = "";
  }

  function applyLangChrome() {
    $langBtn.textContent = lang === "ko" ? "EN" : "한국어";
    $search.placeholder = t("search");
    document.documentElement.lang = lang === "ko" ? "ko" : "en";
    var tag = document.getElementById("site-tagline");
    if (tag) tag.textContent = lang === "en" ? DATA.meta.tagline_en : DATA.meta.tagline_ko;
    var ab = document.getElementById("about-link");
    if (ab) ab.textContent = t("about");
  }

  $tabs.addEventListener("click", function (e) {
    var b = e.target.closest(".tab"); if (!b) return;
    activeCat = b.getAttribute("data-cat");
    renderTabs(); renderFeed();
  });
  $feed.addEventListener("click", function (e) {
    var c = e.target.closest(".card"); if (!c) return;
    var it = items.find(function (i) { return i.id === c.getAttribute("data-id"); });
    if (it) openSheet(it);
  });
  $search.addEventListener("input", function () {
    query = $search.value.trim().toLowerCase(); renderFeed();
  });
  $backdrop.addEventListener("click", closeSheet);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
  $langBtn.addEventListener("click", function () {
    lang = lang === "ko" ? "en" : "ko";
    localStorage.setItem("sc-lang", lang);
    applyLangChrome(); renderTabs(); renderFeed();
  });

  applyLangChrome(); renderTabs(); renderFeed();
})();
