/* ==========================================================================
   DH오토&라이프 플랜 — app.js (V2)
   - 해시 라우팅 SPA: #home #newcar #rent #used #accident #life #partner
   - #rent 인터랙티브 필터/토글(약정 기간·초기비용) + 월 납입료 실시간 재계산
   - 부서별 견적 폼 · 빠른 견적 모달 · 접수 확인 카드(접수번호)
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     SITE_CONFIG — 상담 접수 연결 슬롯
     leadWebhookUrl 에 메일/구글시트(Apps Script 등) 웹훅 URL을 넣으면
     폼 제출 시 접수 내용이 JSON POST로 전송됩니다. 비워 두면 브라우저
     localStorage(SITE_CONFIG.storageKey)에만 저장됩니다.
     ------------------------------------------------------------------------ */
  var SITE_CONFIG = {
    leadWebhookUrl: "",
    storageKey: "dh_auto_life_leads_v1"
  };

  /* ---------- 부서별 견적 폼 설정 ---------- */
  var DEPTS = {
    newcar: {
      name: "신차영업부",
      title: "신차 전용 견적 신청",
      sub: "희망 차종과 구매 방식을 남겨 주시면 담당 매니저가 바로 연결해 드립니다.",
      submit: "신차 견적 신청하기",
      fields: [
        { key: "car", label: "희망 차종 / 트림", type: "text", ph: "예: 그랜저 하이브리드, 쏘렌토", span: 2 },
        { key: "buy", label: "구매 방식", type: "select", ph: "선택해 주세요", options: ["할부", "현금·일시불", "비교 상담"], span: 1 },
        { key: "region", label: "지역", type: "text", ph: "예: 서울 강남, 대구 수성구", span: 1 }
      ]
    },
    rent: {
      name: "신차 장기렌트·리스",
      title: "장기렌트·리스 맞춤 견적 신청",
      sub: "차종과 기간·초기비용 조건을 남겨 주시면 맞춤 견적을 안내드립니다.",
      submit: "맞춤 견적 신청하기",
      fields: [
        { key: "car", label: "희망 차종", type: "text", ph: "예: 쏘렌토 HEV, 카니발 HEV", span: 2 },
        { key: "term", label: "약정 기간", type: "select", ph: "선택해 주세요", options: ["36개월", "48개월", "60개월", "상담 후 결정"], span: 1 },
        { key: "down", label: "초기비용", type: "select", ph: "선택해 주세요", options: ["0% 무보증", "30% 선납", "상담 후 결정"], span: 1 },
        { key: "region", label: "지역", type: "text", ph: "예: 서울 강남, 대구 수성구", span: 2 }
      ]
    },
    used: {
      name: "중고차사업부",
      title: "중고차 전용 상담 신청",
      sub: "대상 차량과 문의 유형을 남겨 주시면 상황에 맞게 안내드립니다.",
      submit: "중고차 상담 신청하기",
      fields: [
        { key: "car", label: "대상 차량", type: "text", ph: "예: 2022년 쏘렌토, 아반떼", span: 2 },
        { key: "kind", label: "문의 유형", type: "select", ph: "선택해 주세요", options: ["내 차 비교 매입", "중고차 구매", "신차 대차"], span: 1 },
        { key: "region", label: "지역", type: "text", ph: "예: 서울 강남, 대구 수성구", span: 1 }
      ]
    },
    accident: {
      name: "사고대차사업부",
      title: "사고대차 전용 상담 신청",
      sub: "사고 차량과 희망 대차 차종, 보험 처리 여부를 남겨 주시면 바로 확인합니다.",
      submit: "사고대차 상담 신청하기",
      fields: [
        { key: "car", label: "사고·희망 대차 차량", type: "text", ph: "예: 본인 차량 모델 · 희망 대차 차종", span: 2 },
        { key: "insure", label: "보험 처리 여부", type: "select", ph: "선택해 주세요", options: ["상대방 과실(보험대차)", "자차·일반", "상담 필요"], span: 1 },
        { key: "region", label: "지역", type: "text", ph: "예: 사고 지역 · 거주 지역", span: 1 }
      ]
    },
    life: {
      name: "라이프사업부",
      title: "라이프 전용 상담 신청",
      sub: "설치 지역과 원하시는 품목을 남겨 주시면 맞춤 조건을 안내드립니다.",
      submit: "라이프 상담 신청하기",
      fields: [
        { key: "kind", label: "상담 유형", type: "select", ph: "선택해 주세요", options: ["정수기·TV·가전렌탈", "상조"], span: 1 },
        { key: "item", label: "희망 품목 / 문의", type: "text", ph: "예: 얼음정수기, TV, 상조 플랜", span: 1 },
        { key: "region", label: "설치 지역", type: "text", ph: "예: 서울 강남, 대구 수성구", span: 2 }
      ]
    },
    partner: {
      name: "지사·파트너",
      title: "파트너 지원 신청",
      sub: "활동 지역과 지원 유형을 남겨 주시면 담당자가 확인 후 연락드립니다.",
      submit: "파트너 지원하기",
      fields: [
        { key: "kind", label: "지원 유형", type: "select", ph: "선택해 주세요", options: ["지사장", "본부장", "영업 파트너"], span: 1 },
        { key: "field", label: "관심 · 경력 분야", type: "text", ph: "예: 신차·렌탈 경력, 관심 사업부", span: 1 },
        { key: "region", label: "활동 가능 지역", type: "text", ph: "예: 서울 강남, 부산 해운대", span: 2 }
      ]
    }
  };

  var VIEWS = ["home", "newcar", "rent", "used", "accident", "life", "partner"];
  var VIEW_TITLES = {
    home: "DH오토&라이프 플랜 — 한 번의 견적으로, 자동차부터 라이프까지",
    newcar: "신차영업부 — DH오토&라이프 플랜",
    rent: "신차 장기렌트·리스 — DH오토&라이프 플랜",
    used: "중고차사업부 — DH오토&라이프 플랜",
    accident: "사고대차사업부 — DH오토&라이프 플랜",
    life: "라이프사업부 — DH오토&라이프 플랜",
    partner: "지사·파트너 — DH오토&라이프 플랜"
  };

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var prefersReduced = false;
  try { prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  var hd = document.getElementById("hd");
  var currentView = "home";
  var pendingRentCar = null;

  /* ========================================================================
     RENT — 필터 / 기간·초기비용 토글
     ======================================================================== */
  var rentState = { brand: "all", seg: "all", term: 60, down: 0, q: "", expanded: false };
  var RENT_POPULAR_LIMIT = 12;
  var TERM_FACTOR = { 36: 1.36, 48: 1.15, 60: 1.0 };
  var DOWN_FACTOR = { 0: 1.0, 30: 0.72 };

  function fmtWon(v) {
    v = Math.round(v);
    var man = Math.floor(v / 10000);
    var rest = v - man * 10000;
    if (rest === 0) return man + "만";
    return man + "만 " + rest.toLocaleString("ko-KR");
  }

  function animatePrice(el, to) {
    var prev = el.dataset.cur;
    var from = prev != null && prev !== "" ? Number(prev) : to;
    el.dataset.cur = String(to);
    if (prefersReduced || from === to) { el.textContent = fmtWon(to); return; }
    var token = String(Number(el.dataset.tok || 0) + 1);
    el.dataset.tok = token;
    var t0 = null, dur = 300;
    function step(ts) {
      if (el.dataset.tok !== token) return;
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtWon(from + (to - from) * eased);
      if (p < 1) requestAnimationFrame(step); else el.textContent = fmtWon(to);
    }
    requestAnimationFrame(step);
  }

  function rentMatches(card, q) {
    if (rentState.brand !== "all" && card.getAttribute("data-brand") !== rentState.brand) return false;
    if (rentState.seg !== "all" && card.getAttribute("data-seg") !== rentState.seg) return false;
    if (q) {
      var hay = (card.getAttribute("data-search") || "") + " " + card.textContent.toLowerCase();
      var tokens = q.split(/\s+/);
      for (var i = 0; i < tokens.length; i++) {
        if (tokens[i] && hay.indexOf(tokens[i]) === -1) return false;
      }
    }
    return true;
  }

  function applyRent() {
    var isDefault = rentState.term === 60 && rentState.down === 0;
    var q = rentState.q.trim().toLowerCase();
    var cards = $$(".rcard");
    var matched = 0, shown = 0;

    cards.forEach(function (card) {
      var ok = rentMatches(card, q);
      var visible = false;
      if (ok) {
        matched++;
        if (rentState.brand !== "all" || q !== "" || rentState.expanded || matched <= RENT_POPULAR_LIMIT) visible = true;
      }
      if (visible) shown++;
      card.classList.toggle("is-hidden", !visible);

      var base = Number(card.getAttribute("data-base"));
      var target = isDefault ? base : Math.round((base * TERM_FACTOR[rentState.term] * DOWN_FACTOR[rentState.down]) / 100) * 100;
      var priceEl = card.querySelector("[data-price]");
      if (priceEl) animatePrice(priceEl, target);

      var cond = card.querySelector("[data-cond]");
      if (cond) {
        cond.textContent = isDefault
          ? "60개월 · 초기비용 0% 기준"
          : "조건별 예상 참고치 · " + rentState.term + "개월 · " + (rentState.down === 0 ? "초기비용 0%" : "30% 선납");
        cond.classList.toggle("is-est", !isDefault);
      }
    });

    var badge = document.getElementById("rmode-badge");
    var text = document.getElementById("rmode-text");
    if (badge) {
      badge.textContent = isDefault ? "참고 예시 금액" : "조건별 예상 참고치";
      badge.classList.toggle("is-est", !isDefault);
    }
    if (text) {
      text.textContent = isDefault
        ? "60개월 · 초기비용 0% — 참고 예시 금액 (공식 출고가 기준 · 신용/약정/실시간 조건에 따라 변동)"
        : rentState.term + "개월 · " + (rentState.down === 0 ? "초기비용 0% 무보증" : "초기비용 30% 선납") + " — 공식 출고가 기준 예상치 · 단순 환산";
    }
    var countEl = document.getElementById("rmode-count");
    if (countEl) {
      if (shown === cards.length) countEl.textContent = "전체 " + cards.length + "종";
      else if (matched === shown) countEl.textContent = "조건 충족 " + matched + "종 · 표시 " + shown + "종";
      else countEl.textContent = "전체 " + matched + "종 중 " + shown + "종 표시";
    }

    $$(".btab[data-brand]").forEach(function (btn) {
      var on = btn.getAttribute("data-brand") === rentState.brand;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-selected", String(on));
    });
    $$(".chip[data-seg]").forEach(function (btn) {
      var on = btn.getAttribute("data-seg") === rentState.seg;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", String(on));
    });
    $$("[data-term]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(Number(btn.getAttribute("data-term")) === rentState.term));
    });
    $$("[data-down]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", String(Number(btn.getAttribute("data-down")) === rentState.down));
    });

    var more = document.getElementById("rent-more");
    if (more) {
      var canExpand = rentState.brand === "all" && q === "" && matched > RENT_POPULAR_LIMIT;
      more.hidden = !canExpand;
      more.textContent = rentState.expanded ? "접기" : "더 보기 (전체 " + matched + "종)";
      more.setAttribute("aria-expanded", String(rentState.expanded));
    }
    var empty = document.getElementById("rent-empty");
    if (empty) empty.hidden = matched !== 0;
    var clearBtn = document.getElementById("rent-search-clear");
    if (clearBtn) clearBtn.hidden = rentState.q === "";
  }

  function initRent() {
    $$(".btab[data-brand]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        rentState.brand = btn.getAttribute("data-brand");
        rentState.expanded = false;
        applyRent();
      });
    });
    $$(".chip[data-seg]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        rentState.seg = btn.getAttribute("data-seg");
        rentState.expanded = false;
        applyRent();
      });
    });
    $$("[data-term]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        rentState.term = Number(btn.getAttribute("data-term"));
        applyRent();
      });
    });
    $$("[data-down]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        rentState.down = Number(btn.getAttribute("data-down"));
        applyRent();
      });
    });
    var qInput = document.getElementById("rent-search");
    var qClear = document.getElementById("rent-search-clear");
    if (qInput) {
      qInput.addEventListener("input", function () {
        rentState.q = qInput.value || "";
        rentState.expanded = false;
        applyRent();
      });
    }
    if (qClear) {
      qClear.addEventListener("click", function () {
        if (qInput) { qInput.value = ""; qInput.focus(); }
        rentState.q = "";
        applyRent();
      });
    }
    var moreBtn = document.getElementById("rent-more");
    if (moreBtn) {
      moreBtn.addEventListener("click", function () {
        rentState.expanded = !rentState.expanded;
        applyRent();
      });
    }
    applyRent();
  }

  /* ========================================================================
     Forms — inline + modal
     ======================================================================== */
  function fieldHTML(prefix, f) {
    var id = prefix + "-" + f.key;
    var span = f.span === 2 ? "span-2" : "span-1";
    var control;
    if (f.type === "select") {
      control = '<select id="' + id + '" data-key="' + f.key + '">' +
        '<option value="">' + esc(f.ph || "선택해 주세요") + '</option>' +
        f.options.map(function (o) { return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join("") +
        "</select>";
    } else {
      control = '<input id="' + id + '" type="text" data-key="' + f.key + '" placeholder="' + esc(f.ph || "") + '" autocomplete="off">';
    }
    return '<div class="field ' + span + '" data-field="' + f.key + '">' +
      '<label for="' + id + '">' + esc(f.label) + "</label>" + control +
      '<p class="err" data-for="' + f.key + '"></p></div>';
  }

  function inlineFormHTML(dept) {
    var d = DEPTS[dept];
    var p = "f-" + dept;
    var fields = d.fields.map(function (f) { return fieldHTML(p, f); }).join("");
    return '<div class="formcard" data-formcard="' + dept + '">' +
      '<div class="formhead">' +
        '<p class="eyebrow"><i aria-hidden="true"></i>QUOTE REQUEST</p>' +
        "<h2>" + esc(d.title) + "</h2>" +
        '<p class="formsub">' + esc(d.sub) + "</p>" +
      "</div>" +
      '<form class="qform" data-dept="' + dept + '" novalidate>' +
        '<div class="fgrid">' + fields +
          '<div class="field span-1" data-field="name"><label for="' + p + '-name">성함 <span class="req" aria-hidden="true">*</span></label>' +
            '<input id="' + p + '-name" type="text" data-role="name" placeholder="성함을 입력해 주세요" autocomplete="name"><p class="err" data-for="name"></p></div>' +
          '<div class="field span-1" data-field="phone"><label for="' + p + '-phone">연락처 <span class="req" aria-hidden="true">*</span></label>' +
            '<input id="' + p + '-phone" type="tel" inputmode="tel" data-role="phone" placeholder="010-0000-0000" autocomplete="tel"><p class="err" data-for="phone"></p></div>' +
          '<div class="field span-2 agree-field" data-field="consent"><label class="agree"><input type="checkbox" data-role="consent"><span>개인정보 수집·이용에 동의합니다.</span></label>' +
            '<button type="button" class="linkbtn" data-privacy-open>내용 보기</button><p class="err" data-for="consent"></p></div>' +
        "</div>" +
        '<button class="btn btn-blue btn-lg full" type="submit">' + esc(d.submit) + ' <i>→</i></button>' +
        '<p class="fnote">입력하신 정보는 상담 응대 목적으로만 사용됩니다.</p>' +
      "</form>" +
      '<div class="receipt" data-role="receipt" hidden></div>' +
    "</div>";
  }

  function receiptRows(lead) {
    var d = DEPTS[lead.dept];
    var rows = [["상담 분야", d ? d.name : lead.dept]];
    lead.fields.forEach(function (f) { if (f.value) rows.push([f.label, f.value]); });
    if (lead.name) rows.push(["성함", lead.name]);
    if (lead.phone) rows.push(["연락처", lead.phone]);
    rows.push(["접수 일시", lead.timeText]);
    return rows;
  }

  function rowsHTML(lead) {
    return receiptRows(lead).map(function (r) {
      return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>";
    }).join("");
  }

  function receiptHTML(lead) {
    return '<div class="rcpt-ico" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>' +
      "</div>" +
      '<p class="rcpt-kicker">RECEIVED</p>' +
      "<h2>견적 신청이 접수되었습니다</h2>" +
      '<p class="rcpt-sub">담당 매니저가 확인 후 순차적으로 연락드립니다.</p>' +
      '<div class="rcpt-id"><span>접수번호</span><b data-receipt-id>' + esc(lead.id) + "</b></div>" +
      '<dl class="rcpt-list">' + rowsHTML(lead) + "</dl>" +
      '<div class="rcpt-act">' +
        '<button class="btn btn-blue btn-lg full" type="button" data-receipt-done>확인</button>' +
        '<button class="linkbtn quiet" type="button" data-receipt-copy>상담 내용 복사</button>' +
      "</div>";
  }

  function digits(v) { return String(v || "").replace(/\D/g, ""); }
  function validPhone(v) {
    var d = digits(v);
    return d.length >= 9 && d.length <= 11 && d.charAt(0) === "0";
  }

  function clearErrors(form) {
    $$(".err", form).forEach(function (el) { el.textContent = ""; });
    $$(".has-err", form).forEach(function (el) { el.classList.remove("has-err"); });
  }

  function setErr(form, key, msg) {
    var err = form.querySelector('.err[data-for="' + key + '"]');
    if (err) err.textContent = msg || "";
    var control = form.querySelector('[data-role="' + key + '"]') || form.querySelector('[data-key="' + key + '"]');
    if (!control && key === "dept") control = form.querySelector("[data-qm-dept]");
    if (control) {
      var f = control.closest(".field");
      if (f) f.classList.toggle("has-err", !!msg);
    }
  }

  function collectForm(form, dept) {
    var d = DEPTS[dept];
    var fields = (d ? d.fields : []).map(function (f) {
      var el = form.querySelector('[data-key="' + f.key + '"]');
      return { key: f.key, label: f.label, value: el ? String(el.value || "").trim() : "" };
    });
    var nameEl = form.querySelector('[data-role="name"]');
    var phoneEl = form.querySelector('[data-role="phone"]');
    var consentEl = form.querySelector('[data-role="consent"]');
    return {
      fields: fields,
      name: nameEl ? nameEl.value.trim() : "",
      phone: phoneEl ? phoneEl.value.trim() : "",
      consent: consentEl ? consentEl.checked : false
    };
  }

  function validateForm(form, data) {
    clearErrors(form);
    var ok = true;
    if (!data.name) { setErr(form, "name", "성함을 입력해 주세요."); ok = false; }
    if (!data.phone) { setErr(form, "phone", "연락처를 입력해 주세요."); ok = false; }
    else if (!validPhone(data.phone)) { setErr(form, "phone", "연락처를 정확히 입력해 주세요. (예: 010-0000-0000)"); ok = false; }
    if (!data.consent) { setErr(form, "consent", "개인정보 수집·이용에 동의해 주세요."); ok = false; }
    return ok;
  }

  function two(n) { return (n < 10 ? "0" : "") + n; }

  function makeLead(dept, data) {
    var now = new Date();
    var id = "DH-" + String(now.getFullYear()).slice(2) + two(now.getMonth() + 1) + two(now.getDate()) + "-" + (1000 + Math.floor(Math.random() * 9000));
    var timeText = now.getFullYear() + "." + two(now.getMonth() + 1) + "." + two(now.getDate()) + " " + two(now.getHours()) + ":" + two(now.getMinutes());
    return {
      id: id,
      dept: dept,
      fields: data.fields || [],
      name: data.name || "",
      phone: data.phone || "",
      timeText: timeText,
      createdAt: now.toISOString()
    };
  }

  function saveLead(lead) {
    var list = [];
    try { list = JSON.parse(localStorage.getItem(SITE_CONFIG.storageKey) || "[]"); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    list.push(lead);
    try { localStorage.setItem(SITE_CONFIG.storageKey, JSON.stringify(list)); } catch (e) {}
    if (SITE_CONFIG.leadWebhookUrl) {
      try {
        fetch(SITE_CONFIG.leadWebhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(lead)
        }).catch(function () {});
      } catch (e) {}
    }
  }

  function leadText(lead) {
    var d = DEPTS[lead.dept];
    var lines = ["[DH오토&라이프 플랜 견적 신청]", "접수번호: " + lead.id, "상담 분야: " + (d ? d.name : lead.dept)];
    lead.fields.forEach(function (f) { if (f.value) lines.push(f.label + ": " + f.value); });
    if (lead.name) lines.push("성함: " + lead.name);
    if (lead.phone) lines.push("연락처: " + lead.phone);
    lines.push("접수 일시: " + lead.timeText);
    return lines.join("\n");
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      ta.style.top = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyLead(lead, btn) {
    var text = leadText(lead);
    var done = function (ok) {
      if (!btn.dataset.origText) btn.dataset.origText = btn.textContent;
      btn.textContent = ok ? "복사되었습니다" : "복사 실패 — 길게 눌러 선택해 주세요";
      clearTimeout(btn._t);
      btn._t = setTimeout(function () { btn.textContent = btn.dataset.origText; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
    } else {
      done(fallbackCopy(text));
    }
  }

  /* ---------- inline forms ---------- */
  function bindInlineForm(host) {
    var dept = host.getAttribute("data-inline-form");
    if (!DEPTS[dept]) return;
    host.innerHTML = inlineFormHTML(dept);
    var form = host.querySelector("form");
    var rc = host.querySelector('[data-role="receipt"]');

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = collectForm(form, dept);
      if (!validateForm(form, data)) {
        var firstErr = form.querySelector(".has-err input, .has-err select");
        if (firstErr) firstErr.focus();
        return;
      }
      var lead = makeLead(dept, data);
      saveLead(lead);
      form.hidden = true;
      rc._lead = lead;
      rc.innerHTML = receiptHTML(lead);
      rc.hidden = false;
      var hhRc = hd ? hd.offsetHeight : 0;
      var rcTop = rc.getBoundingClientRect().top + window.pageYOffset - hhRc - 20;
      window.scrollTo({ top: Math.max(0, rcTop), behavior: prefersReduced ? "auto" : "smooth" });
    });

    ["input", "change"].forEach(function (evt) {
      form.addEventListener(evt, function (e) {
        var t = e.target;
        if (!t || !t.matches) return;
        var key = t.getAttribute("data-key") || t.getAttribute("data-role");
        if (key) setErr(form, key, "");
      });
    });
  }

  function resetInlineReceipt(host) {
    var form = host.querySelector("form");
    var rc = host.querySelector('[data-role="receipt"]');
    if (!form || !rc) return;
    rc.hidden = true;
    rc.innerHTML = "";
    rc._lead = null;
    form.reset();
    clearErrors(form);
    form.hidden = false;
  }

  function prefillInlineForm(dept, values) {
    var host = document.querySelector('[data-inline-form="' + dept + '"]');
    if (!host) return null;
    var card = host.querySelector(".formcard");
    var form = host.querySelector("form");
    if (!form || !card) return null;
    resetInlineReceipt(host);
    Object.keys(values || {}).forEach(function (k) {
      var el = form.querySelector('[data-key="' + k + '"]');
      if (el) { el.value = values[k]; setErr(form, k, ""); }
    });
    setTimeout(function () {
      var hh = hd ? hd.offsetHeight : 0;
      var top = card.getBoundingClientRect().top + window.pageYOffset - hh - 18;
      window.scrollTo({ top: Math.max(0, top), behavior: prefersReduced ? "auto" : "smooth" });
      card.classList.remove("flash");
      void card.offsetWidth;
      card.classList.add("flash");
      var first = form.querySelector("[data-key]");
      if (first) setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }, prefersReduced ? 0 : 320);
    }, 20);
    return form;
  }

  /* ========================================================================
     Quote modal
     ======================================================================== */
  var qModal = document.getElementById("quote-modal");
  var qFormWrap = document.getElementById("qm-form-wrap");
  var qForm = document.getElementById("qm-form");
  var qDyn = document.getElementById("qm-dyn");
  var qDept = document.getElementById("qm-dept");
  var qReceipt = document.getElementById("qm-receipt");
  var modalLead = null;

  var pvModal = document.getElementById("privacy-modal");

  function syncScrollLock() {
    var any = (qModal && qModal.open) || (pvModal && pvModal.open);
    document.body.style.overflow = any ? "hidden" : "";
  }

  function renderModalDyn(dept) {
    if (!qDyn) return;
    if (!dept || !DEPTS[dept]) { qDyn.innerHTML = ""; return; }
    qDyn.innerHTML = DEPTS[dept].fields.map(function (f) { return fieldHTML("qm", f); }).join("");
  }

  function openQuote(opts) {
    opts = opts || {};
    if (!qModal) return;
    closeMenu();
    modalLead = null;
    qForm.reset();
    clearErrors(qForm);
    qReceipt.hidden = true;
    qFormWrap.hidden = false;
    var dept = opts.dept && DEPTS[opts.dept] ? opts.dept : "";
    qDept.value = dept;
    renderModalDyn(dept);
    if (opts.prefill) {
      Object.keys(opts.prefill).forEach(function (k) {
        var el = qForm.querySelector('[data-key="' + k + '"]');
        if (el) el.value = opts.prefill[k];
      });
    }
    if (opts.name) qForm.querySelector('[data-role="name"]').value = opts.name;
    if (opts.phone) qForm.querySelector('[data-role="phone"]').value = opts.phone;
    if (!qModal.open) qModal.showModal();
    syncScrollLock();
    setTimeout(function () {
      if (qModal.open && !qFormWrap.hidden) {
        var target = qDept.value ? qForm.querySelector("[data-key]") : qDept;
        if (target) { try { target.focus({ preventScroll: true }); } catch (e) {} }
      }
    }, 30);
  }

  function closeQuote() {
    if (qModal && qModal.open) qModal.close();
  }

  function showModalReceipt(lead) {
    if (!qModal) return;
    modalLead = lead;
    qFormWrap.hidden = true;
    qReceipt.hidden = false;
    qReceipt.querySelector("[data-receipt-id]").textContent = lead.id;
    qReceipt.querySelector("[data-receipt-list]").innerHTML = rowsHTML(lead);
    if (!qModal.open) qModal.showModal();
    syncScrollLock();
    var inEl = qModal.querySelector(".modal-in");
    if (inEl) inEl.scrollTop = 0;
  }

  function openPrivacy() {
    if (!pvModal) return;
    if (!pvModal.open) pvModal.showModal();
    syncScrollLock();
  }
  function closePrivacy() {
    if (pvModal && pvModal.open) pvModal.close();
  }

  if (qModal) {
    qDept.addEventListener("change", function () {
      setErr(qForm, "dept", "");
      renderModalDyn(qDept.value);
    });

    qForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var dept = qDept.value;
      var data = {
        fields: [],
        name: (qForm.querySelector('[data-role="name"]') || {}).value || "",
        phone: (qForm.querySelector('[data-role="phone"]') || {}).value || "",
        consent: !!(qForm.querySelector('[data-role="consent"]') || {}).checked
      };
      data.name = data.name.trim();
      data.phone = data.phone.trim();
      var ok = validateForm(qForm, data);
      if (!dept || !DEPTS[dept]) { setErr(qForm, "dept", "상담 분야를 선택해 주세요."); ok = false; }
      if (ok) data.fields = collectForm(qForm, dept).fields;
      if (!ok) {
        var bad = qForm.querySelector(".has-err input, .has-err select");
        if (bad) bad.focus();
        return;
      }
      var lead = makeLead(dept, data);
      saveLead(lead);
      showModalReceipt(lead);
    });

    ["input", "change"].forEach(function (evt) {
      qForm.addEventListener(evt, function (e) {
        var t = e.target;
        if (!t || !t.matches) return;
        var key = t.getAttribute("data-key") || t.getAttribute("data-role");
        if (key) setErr(qForm, key, "");
      });
    });

    qModal.addEventListener("click", function (e) { if (e.target === qModal) qModal.close(); });
    qModal.addEventListener("close", function () {
      qReceipt.hidden = true;
      qFormWrap.hidden = false;
      qForm.reset();
      clearErrors(qForm);
      qDept.value = "";
      qDyn.innerHTML = "";
      modalLead = null;
      syncScrollLock();
    });
  }

  if (pvModal) {
    pvModal.addEventListener("click", function (e) { if (e.target === pvModal) pvModal.close(); });
    pvModal.addEventListener("close", syncScrollLock);
  }

  /* ========================================================================
     Quick bar (home hero)
     ======================================================================== */
  var quickbar = document.getElementById("quickbar");
  if (quickbar) {
    var qbDept = document.getElementById("qb-dept");
    var qbMsg = document.getElementById("qb-msg");
    var qbPhone = document.getElementById("qb-phone");
    var qbErr = document.getElementById("qb-err");

    function qbShowErr(msg) {
      if (!qbErr) return;
      qbErr.textContent = msg;
      qbErr.hidden = !msg;
      if (msg) {
        quickbar.classList.remove("has-err");
        void quickbar.offsetWidth;
        quickbar.classList.add("has-err");
      }
    }
    [qbDept, qbMsg, qbPhone].forEach(function (el) {
      if (!el) return;
      el.addEventListener("input", function () { qbShowErr(""); });
      el.addEventListener("change", function () { qbShowErr(""); });
    });

    quickbar.addEventListener("submit", function (e) {
      e.preventDefault();
      var dept = qbDept.value;
      var msg = qbMsg.value.trim();
      var phone = qbPhone.value.trim();
      qbShowErr("");
      if (!dept || !DEPTS[dept]) { qbShowErr("상담 분야를 선택해 주세요."); qbDept.focus(); return; }
      if (!phone) { qbShowErr("연락처를 입력해 주세요."); qbPhone.focus(); return; }
      if (!validPhone(phone)) { qbShowErr("연락처를 정확히 입력해 주세요. (예: 010-0000-0000)"); qbPhone.focus(); return; }

      var d = DEPTS[dept];
      var fields = [];
      d.fields.forEach(function (f) {
        if (f.type !== "select" && f.key !== "region") fields.push({ key: f.key, label: f.label, value: msg });
      });
      var lead = makeLead(dept, { fields: fields, name: "", phone: phone, consent: true });
      saveLead(lead);
      quickbar.reset();
      showModalReceipt(lead);
    });
  }

  /* ========================================================================
     Life tabs
     ======================================================================== */
  function switchLifeTab(name) {
    $$(".ltab").forEach(function (t) {
      t.setAttribute("aria-selected", String(t.getAttribute("data-lifetab") === name));
    });
    $$(".lpanel").forEach(function (p) {
      p.hidden = p.getAttribute("data-lifepanel") !== name;
    });
    var form = document.querySelector('[data-inline-form="life"] form');
    if (form) {
      var kind = form.querySelector('[data-key="kind"]');
      if (kind) kind.value = name === "sangjo" ? "상조" : "정수기·TV·가전렌탈";
    }
  }
  $$(".ltab").forEach(function (tab) {
    tab.addEventListener("click", function () { switchLifeTab(tab.getAttribute("data-lifetab")); });
  });

  /* ========================================================================
     Navigation / hash routing
     ======================================================================== */
  var hamb = document.getElementById("hamb");
  var mnav = document.getElementById("mnav");

  function closeMenu() {
    if (!mnav || !hamb) return;
    mnav.hidden = true;
    hamb.setAttribute("aria-expanded", "false");
    hamb.setAttribute("aria-label", "메뉴 열기");
  }
  if (hamb && mnav) {
    hamb.addEventListener("click", function () {
      var open = mnav.hidden;
      mnav.hidden = !open;
      hamb.setAttribute("aria-expanded", String(open));
      hamb.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    });
    $$("a", mnav).forEach(function (a) { a.addEventListener("click", closeMenu); });
    window.addEventListener("resize", function () { if (window.innerWidth > 1080 && !mnav.hidden) closeMenu(); });
  }

  function parseHash() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    return VIEWS.indexOf(h) > -1 ? h : "home";
  }

  function showView(view, opts) {
    opts = opts || {};
    if (VIEWS.indexOf(view) === -1) view = "home";
    currentView = view;
    $$(".view").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== view; });
    $$(".gnav a[data-nav], .mnav-list a[data-nav]").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-nav") === view);
    });
    $$(".dock a[data-dock]").forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-dock") === view);
    });
    document.title = VIEW_TITLES[view] || VIEW_TITLES.home;
    closeMenu();
    if (!opts.keepScroll) window.scrollTo({ top: 0, behavior: "auto" });

    if (view === "rent" && pendingRentCar) {
      var car = pendingRentCar;
      pendingRentCar = null;
      setTimeout(function () {
        prefillInlineForm("rent", {
          car: car,
          term: rentState.term + "개월",
          down: rentState.down === 0 ? "0% 무보증" : "30% 선납"
        });
      }, 90);
    }
  }

  function route() { showView(parseHash()); }
  window.addEventListener("hashchange", route);

  function goRentCar(car) {
    if (currentView === "rent") {
      prefillInlineForm("rent", {
        car: car,
        term: rentState.term + "개월",
        down: rentState.down === 0 ? "0% 무보증" : "30% 선납"
      });
    } else {
      pendingRentCar = car;
      if (location.hash === "#rent") route(); else location.hash = "#rent";
    }
  }

  /* ========================================================================
     Global click delegation
     ======================================================================== */
  document.addEventListener("click", function (e) {
    var el;

    if ((el = e.target.closest("[data-quote-open]"))) {
      e.preventDefault();
      openQuote({ dept: currentView === "home" ? "" : currentView });
      return;
    }
    if ((el = e.target.closest("[data-quote-close]"))) {
      e.preventDefault();
      closeQuote();
      return;
    }
    if ((el = e.target.closest("[data-privacy-open]"))) {
      e.preventDefault();
      openPrivacy();
      return;
    }
    if ((el = e.target.closest("[data-privacy-close]"))) {
      e.preventDefault();
      closePrivacy();
      return;
    }
    if ((el = e.target.closest("[data-rent-pick], .rcard"))) {
      var rcard = el.closest(".rcard");
      if (rcard) {
        prefillInlineForm("rent", {
          car: rcard.getAttribute("data-car"),
          term: rentState.term + "개월",
          down: rentState.down === 0 ? "0% 무보증" : "30% 선납"
        });
      }
      return;
    }
    if ((el = e.target.closest("[data-acc-pick], .acard"))) {
      var acard = el.closest(".acard");
      if (acard) prefillInlineForm("accident", { car: acard.getAttribute("data-car") });
      return;
    }
    if ((el = e.target.closest("[data-life-pick], .lcard"))) {
      var lcard = el.closest(".lcard");
      if (lcard) prefillInlineForm("life", { kind: lcard.getAttribute("data-life-type"), item: lcard.getAttribute("data-life-item") });
      return;
    }
    if ((el = e.target.closest("[data-preview-car]"))) {
      e.preventDefault();
      goRentCar(el.getAttribute("data-preview-car"));
      return;
    }
    if ((el = e.target.closest("[data-receipt-copy]"))) {
      var rc = el.closest(".receipt");
      var lead = rc ? (rc.id === "qm-receipt" ? modalLead : rc._lead) : null;
      if (lead) copyLead(lead, el);
      return;
    }
    if ((el = e.target.closest("[data-receipt-done]"))) {
      var host = el.closest(".form-host");
      if (host) {
        var card = host.querySelector(".formcard");
        resetInlineReceipt(host);
        if (card) {
          var hh = hd ? hd.offsetHeight : 0;
          var top = card.getBoundingClientRect().top + window.pageYOffset - hh - 18;
          window.scrollTo({ top: Math.max(0, top), behavior: prefersReduced ? "auto" : "smooth" });
        }
      }
      return;
    }
    if ((el = e.target.closest("[data-scroll]"))) {
      e.preventDefault();
      var target = document.getElementById(el.getAttribute("data-scroll"));
      if (target) {
        var hh2 = hd ? hd.offsetHeight : 0;
        var top2 = target.getBoundingClientRect().top + window.pageYOffset - hh2 - 18;
        window.scrollTo({ top: Math.max(0, top2), behavior: prefersReduced ? "auto" : "smooth" });
      }
      return;
    }

    /* 같은 해시 링크 누르면 맨 위로 */
    var a = e.target.closest('a[href^="#"]');
    if (a) {
      var href = a.getAttribute("href");
      if (href && href === location.hash && VIEWS.indexOf(href.slice(1)) > -1) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
      }
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && mnav && !mnav.hidden) { closeMenu(); if (hamb) hamb.focus(); }
  });

  /* ========================================================================
     Scroll state + init
     ======================================================================== */
  var ticking = false;
  window.addEventListener("scroll", function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      if (hd) hd.classList.toggle("scrolled", window.pageYOffset > 12);
    });
  }, { passive: true });

  $$("[data-inline-form]").forEach(bindInlineForm);
  initRent();
  route();
})();
