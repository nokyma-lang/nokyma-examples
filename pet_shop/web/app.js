(() => {
  "use strict";

  const SUPPORTED_LANGS = ["en", "es", "fr", "de", "pt", "it", "ja", "zh"];
  const CURRENCIES = ["EUR", "USD", "GBP", "JPY", "MXN", "BRL", "CHF", "CNY"];

  const DEMO_CREDENTIALS = {
    USER: { email: "user@petshop.local", password: "petshop-user-2026", role: "USER" },
    ADMIN: { email: "admin@petshop.local", password: "petshop-admin-2026", role: "ADMIN" }
  };

  const state = {
    lang: detectInitialLang(),
    currency: localStorage.getItem("nokyma_petshop_currency") || "EUR",
    activeTab: "catalog",
    stage: "dev",
    version: "",
    apiHealthy: false,
    roleMode: "anon", // "anon" | "USER" | "ADMIN" | "custom"
    token: "",
    claims: null,
    pets: [],
    quoteCache: new Map(),
    photoMetaCache: new Map(),
    photoBust: new Map(),
    filterSearch: "",
    filterCategory: "all",
    filterStatus: "all",
    httpLogs: [],
    mcpRpcId: 1,
    modalMode: "create", // "create" | "edit" | "photo"
    editingPetId: "",
    stagedPhoto: null // { base64, dataUrl, mime, bytes, width, height, name, resized }
  };

  // ── Localization & Formatting Helpers ──────────────────────────────────
  function detectInitialLang() {
    const saved = localStorage.getItem("nokyma_petshop_lang");
    if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
    const nav = (navigator.language || "en").split("-")[0].toLowerCase();
    return SUPPORTED_LANGS.includes(nav) ? nav : "en";
  }

  function t(key) {
    const all = window.NOKYMA_PETSHOP_I18N || {};
    const dict = all[state.lang] || all.en || {};
    return dict[key] || (all.en && all.en[key]) || key;
  }

  function escHtml(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatEurCents(cents) {
    const num = Number(cents);
    if (!Number.isFinite(num)) return "€0.00";
    try {
      return new Intl.NumberFormat(state.lang, { style: "currency", currency: "EUR" }).format(num / 100);
    } catch (_) {
      const sign = num < 0 ? "-" : "";
      return `${sign}€${(Math.abs(num) / 100).toFixed(2)}`;
    }
  }

  function formatBytesKB(bytes) {
    const n = Number(bytes || 0);
    if (!Number.isFinite(n) || n <= 0) return "0.0 KB";
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
    return `${(n / 1024).toFixed(1)} KB`;
  }

  function shortMime(mime) {
    const m = String(mime || "").toLowerCase();
    if (m.includes("jpeg") || m.includes("jpg")) return "JPEG";
    if (m.includes("png")) return "PNG";
    if (m.includes("webp")) return "WebP";
    return m ? m.replace("image/", "").toUpperCase() : "IMG";
  }

  function applyTranslations() {
    document.documentElement.lang = state.lang;
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });
    updateAuthUI();
    renderHealthPill();
    renderCatalog();
  }

  // ── Toast Notifications ────────────────────────────────────────────────
  function showToast(message, kind = "ok") {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast toast-${kind}`;
    toast.innerHTML = `<span>${escHtml(message)}</span><button type="button" class="btn btn-ghost btn-sm" style="padding:1px 6px;">✕</button>`;
    const remove = () => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    };
    toast.querySelector("button").addEventListener("click", remove);
    container.appendChild(toast);
    setTimeout(remove, 4200);
  }

  // ── Animated Architecture Pipeline Bar ─────────────────────────────────
  function pulsePipeline(nodeIds) {
    const seq = nodeIds || ["flow-http", "flow-decode", "flow-pg", "flow-outbox", "flow-mongo"];
    seq.forEach((id, idx) => {
      const el = document.getElementById(id);
      if (!el) return;
      setTimeout(() => {
        el.classList.add("pulse");
        setTimeout(() => el.classList.remove("pulse"), 360);
      }, idx * 115);
    });
  }

  // ── JWT Decoding & Auth State ──────────────────────────────────────────
  function decodeJwtClaims(token) {
    if (!token || typeof token !== "string") return null;
    const raw = token.replace(/^Bearer\s+/i, "").trim();
    const parts = raw.split(".");
    if (parts.length !== 3) return null;
    try {
      const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
      return JSON.parse(atob(padded));
    } catch (_) {
      return null;
    }
  }

  function isAdminActive() {
    if (state.roleMode === "ADMIN") return true;
    const roles = String((state.claims && state.claims.roles) || "");
    return roles.split(",").map((s) => s.trim()).includes("ADMIN");
  }

  function updateAuthUI() {
    const btnAnon = document.getElementById("role-btn-anon");
    const btnUser = document.getElementById("role-btn-user");
    const btnAdmin = document.getElementById("role-btn-admin");
    btnAnon.classList.toggle("active", state.roleMode === "anon");
    btnUser.classList.toggle("active", state.roleMode === "USER");
    btnAdmin.classList.toggle("active", state.roleMode === "ADMIN");

    const chip = document.getElementById("jwt-identity-chip");
    if (!state.token) {
      chip.textContent = t("activeRoleAnon");
    } else {
      const sub = (state.claims && state.claims.sub) || state.roleMode;
      const roles = (state.claims && state.claims.roles) || state.roleMode;
      chip.textContent = `${t("activeRoleJwt")}: ${sub} [${roles}]`;
    }

    const hint = document.getElementById("modal-role-hint");
    if (hint) {
      hint.textContent = isAdminActive()
        ? `JWT: ${(state.claims && state.claims.sub) || "ADMIN"} (pets:write)`
        : t("toastNeedAdminHint");
    }
  }

  // ── Core HTTP Fetch Wrapper & Client Inspector ─────────────────────────
  function recordHttpInspector(entry) {
    state.httpLogs.unshift(entry);
    if (state.httpLogs.length > 25) state.httpLogs.length = 25;
    renderHttpInspector();
  }

  function renderHttpInspector() {
    const container = document.getElementById("http-inspector-log");
    if (!container) return;
    if (state.httpLogs.length === 0) {
      container.innerHTML = `<div class="muted text-xs">${escHtml(t("inspectorEmpty"))}</div>`;
      return;
    }
    container.innerHTML = state.httpLogs
      .map((item) => {
        const badgeCls =
          item.status >= 200 && item.status < 300
            ? "badge-ok"
            : item.status === 401 || item.status === 403 || item.status === 415
              ? "badge-warn"
              : "badge-err";
        const reqStr =
          item.reqBody !== undefined
            ? typeof item.reqBody === "string"
              ? item.reqBody
              : JSON.stringify(item.reqBody, null, 2)
            : "(empty body)";
        const resStr =
          item.resJson !== null && item.resJson !== undefined
            ? JSON.stringify(item.resJson, null, 2)
            : String(item.resText || "");
        return `
          <details class="log-entry">
            <summary>
              <span class="log-head-left">
                <span class="badge ${badgeCls}">${item.status}</span>
                <strong>${escHtml(item.method)}</strong>
                <span>${escHtml(item.path)}</span>
              </span>
              <span class="muted">${escHtml(item.time)} · ${item.durationMs.toFixed(1)} ms</span>
            </summary>
            <div class="log-detail-grid">
              <div class="text-xs muted">Request (Accept-Language: ${escHtml(item.lang)}, Role: ${escHtml(item.roleTag)})</div>
              <pre class="log-body">${escHtml(reqStr.length > 1400 ? reqStr.slice(0, 1400) + "… [truncated]" : reqStr)}</pre>
              <div class="text-xs muted">Response</div>
              <pre class="log-body">${escHtml(resStr.length > 2400 ? resStr.slice(0, 2400) + "… [truncated]" : resStr)}</pre>
            </div>
          </details>`;
      })
      .join("");
  }

  async function apiFetch(method, path, bodyObj, opts = {}) {
    const lang = opts.lang || state.lang;
    const headers = {
      "Accept-Language": lang
    };

    const tok = opts.token !== undefined ? opts.token : state.token;
    if (tok) {
      const cleanTok = tok.replace(/^Bearer\s+/i, "").trim();
      headers["X-Nokyma-Token"] = cleanTok;
      headers["Authorization"] = `Bearer ${cleanTok}`;
    }

    let rawBody;
    if (opts.rawBody !== undefined) {
      rawBody = opts.rawBody;
      headers["Content-Type"] = opts.contentType || "application/json";
    } else if (bodyObj !== undefined) {
      rawBody = JSON.stringify(bodyObj);
      headers["Content-Type"] = "application/json";
    }

    const t0 = performance.now();
    let status = 0;
    let ok = false;
    let text = "";
    let json = null;

    try {
      const resp = await fetch(path, { method, headers, body: rawBody });
      status = resp.status;
      ok = resp.ok;
      text = await resp.text();
      try {
        json = JSON.parse(text);
      } catch (_) {
        json = null;
      }
    } catch (err) {
      status = 0;
      ok = false;
      text = String(err && err.message ? err.message : err);
    }

    const durationMs = performance.now() - t0;

    if (!opts.silent) {
      const now = new Date();
      const time = now.toTimeString().split(" ")[0];
      const roleTag = tok ? (opts.roleLabel || state.roleMode || "JWT") : "anon";
      const loggedReqBody =
        bodyObj && bodyObj.data_base64
          ? { ...bodyObj, data_base64: `<base64 ${bodyObj.data_base64.length} chars>` }
          : opts.rawBody !== undefined
            ? opts.rawBody
            : bodyObj;
      recordHttpInspector({
        time,
        method,
        path,
        status,
        durationMs,
        lang,
        roleTag,
        reqBody: loggedReqBody,
        resJson: json,
        resText: text
      });
    }

    return { status, ok, text, json, durationMs };
  }

  // ── Health & Login Controllers ─────────────────────────────────────────
  function renderHealthPill() {
    const dot = document.getElementById("health-dot");
    const txt = document.getElementById("health-text");
    if (!dot || !txt) return;
    if (state.apiHealthy) {
      dot.className = "status-dot ok";
      const parts = [t("apiOnline")];
      if (state.stage) parts.push(state.stage);
      if (state.version) parts.push(String(state.version).startsWith("v") ? state.version : `v${state.version}`);
      txt.textContent = parts.join(" · ");
    } else {
      dot.className = "status-dot err";
      txt.textContent = t("apiOffline");
    }
  }

  async function checkHealth(silent = true) {
    const res = await apiFetch("GET", "/health", undefined, { silent });
    if (res.ok && res.json && res.json.ok) {
      state.apiHealthy = true;
      if (res.json.stage) state.stage = String(res.json.stage);
      if (res.json.version) state.version = String(res.json.version);
      if (state.stage === "prod") {
        document.getElementById("custom-jwt-bar").classList.remove("hidden");
      }
    } else {
      state.apiHealthy = false;
    }
    renderHealthPill();
  }

  async function switchRole(targetRole) {
    if (targetRole === "anon") {
      state.token = "";
      state.claims = null;
      state.roleMode = "anon";
      updateAuthUI();
      showToast(t("toastSwitchedAnon"), "ok");
      if (state.activeTab === "obs") refreshObservability();
      return;
    }

    const creds = DEMO_CREDENTIALS[targetRole];
    if (!creds) return;
    const res = await apiFetch("POST", "/auth/login", creds, { token: "" });
    if (res.ok && res.json && res.json.token) {
      state.token = res.json.token;
      state.claims = decodeJwtClaims(state.token);
      state.roleMode = targetRole;
      updateAuthUI();
      showToast(`${t("toastLoggedIn")} ${targetRole}`, "ok");
      refreshObservability();
    } else {
      const msg = (res.json && (res.json.message || res.json.error)) || `HTTP ${res.status}`;
      if (res.status === 403 && state.stage === "prod") {
        document.getElementById("custom-jwt-bar").classList.remove("hidden");
      }
      showToast(msg, "err");
    }
  }

  async function obtainProbeToken(roleName) {
    if (roleName === "ADMIN" && isAdminActive() && state.token) return state.token;
    if (roleName === "USER" && state.roleMode === "USER" && state.token) return state.token;
    if (state.stage === "prod") return state.token;
    const creds = DEMO_CREDENTIALS[roleName];
    if (!creds) return state.token;
    const loginRes = await apiFetch("POST", "/auth/login", creds, { token: "", silent: true });
    if (loginRes.ok && loginRes.json && loginRes.json.token) {
      return loginRes.json.token;
    }
    return state.token;
  }

  // ── Species Inline SVG Artworks (Crisp Zero-Broken-Image Fallback) ─────
  function speciesSvgMarkup(category) {
    const cat = String(category || "other").toLowerCase();
    if (cat === "dog") {
      return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 24c-5-6-10-2-9 6 1 5 5 7 8 5" />
        <path d="M46 24c5-6 10-2 9 6-1 5-5 7-8 5" />
        <rect x="17" y="18" width="30" height="28" rx="13" fill="currentColor" fill-opacity="0.10" />
        <circle cx="26" cy="30" r="2.2" fill="currentColor" />
        <circle cx="38" cy="30" r="2.2" fill="currentColor" />
        <ellipse cx="32" cy="36" rx="3.5" ry="2.4" fill="currentColor" />
        <path d="M28 41c2 2 6 2 8 0" />
      </svg>`;
    }
    if (cat === "cat") {
      return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M18 26V13l10 8h8l10-8v13c3 3 4 7 4 11 0 9-8 15-18 15S14 46 14 37c0-4 1-8 4-11z" fill="currentColor" fill-opacity="0.10" />
        <circle cx="25.5" cy="33" r="2.1" fill="currentColor" />
        <circle cx="38.5" cy="33" r="2.1" fill="currentColor" />
        <polygon points="32,37 29.5,39.5 34.5,39.5" fill="currentColor" />
        <path d="M10 35h9M10 39h9M45 35h9M45 39h9" />
      </svg>`;
    }
    if (cat === "bird") {
      return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M44 22c0-6-5-10-11-10s-10 4-11 10c-6 3-10 9-10 17h26c9 0 15-6 15-14 0-1-3-3-9-3z" fill="currentColor" fill-opacity="0.10" />
        <polygon points="48,21 56,24 48,27" fill="currentColor" />
        <circle cx="37" cy="20" r="2" fill="currentColor" />
        <path d="M24 31c4-2 9-1 12 3M26 39v9M34 39v9" />
      </svg>`;
    }
    if (cat === "rabbit") {
      return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M24 27V12c0-3 3-5 5-3 2 2 2 9 2 16M40 27V12c0-3-3-5-5-3-2 2-2 9-2 16" />
        <ellipse cx="32" cy="39" rx="15" ry="13" fill="currentColor" fill-opacity="0.10" />
        <circle cx="26.5" cy="36" r="2" fill="currentColor" />
        <circle cx="37.5" cy="36" r="2" fill="currentColor" />
        <circle cx="32" cy="41" r="2" fill="currentColor" />
        <path d="M29 45c2 1.5 4 1.5 6 0" />
      </svg>`;
    }
    return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <ellipse cx="32" cy="40" rx="11" ry="9" fill="currentColor" fill-opacity="0.10" />
      <circle cx="19" cy="27" r="4.2" />
      <circle cx="27.5" cy="21" r="4.2" />
      <circle cx="36.5" cy="21" r="4.2" />
      <circle cx="45" cy="27" r="4.2" />
    </svg>`;
  }

  // ── Catalog Loading, Currency Quotes & Photo Metadata ──────────────────
  function normalizePet(raw) {
    const id = String(raw.id || raw._id || "");
    const category = String(raw.category || "other").toLowerCase();
    return {
      id,
      name: String(raw.name || id || "Companion"),
      category,
      breed: String(raw.breed || ""),
      age_months: raw.age_months !== undefined && raw.age_months !== null ? Number(raw.age_months) : null,
      price_cents: Number(raw.price_cents != null ? raw.price_cents : Math.round(Number(raw.price || 0) * 100)),
      status: String(raw.status || "available").toLowerCase(),
      description: String(raw.description || ""),
      photo_url: String(raw.photo_url || ""),
      photo_mime: String(raw.photo_mime || raw.mime || ""),
      photo_bytes: Number(raw.photo_bytes || raw.bytes || 0)
    };
  }

  async function loadCatalog(silent = true) {
    const res = await apiFetch("GET", "/pets", undefined, { silent });
    if (res.ok && Array.isArray(res.json)) {
      state.pets = res.json.map(normalizePet);
    }
    updateMcpPresetArgs();
    renderCatalog();
    await hydrateCatalogQuotesAndPhotos();
  }

  async function hydrateCatalogQuotesAndPhotos() {
    const cur = state.currency;
    const lang = state.lang;
    const tasks = [];

    for (const pet of state.pets) {
      if (!pet.id) continue;
      const qKey = `${pet.id}|${cur}|${lang}`;
      if (!state.quoteCache.has(qKey)) {
        tasks.push(
          apiFetch(
            "GET",
            `/pets/${encodeURIComponent(pet.id)}/quote?currency=${encodeURIComponent(cur)}`,
            undefined,
            { silent: true }
          ).then((r) => {
            if (r.ok && r.json && r.json.formatted) {
              state.quoteCache.set(qKey, r.json);
            }
          })
        );
      }

      if (pet.photo_url && !pet.photo_mime && !state.photoMetaCache.has(pet.id)) {
        tasks.push(
          fetch(pet.photo_url, { method: "GET" })
            .then(async (resp) => {
              if (!resp.ok) return;
              const mime = resp.headers.get("Content-Type") || "";
              let bytes = Number(resp.headers.get("Content-Length") || 0);
              if (!bytes) {
                const buf = await resp.arrayBuffer();
                bytes = buf.byteLength;
              }
              state.photoMetaCache.set(pet.id, { mime, bytes });
            })
            .catch(() => {})
        );
      }
    }

    if (tasks.length > 0) {
      await Promise.all(tasks);
      renderCatalog();
    }
  }

  function statusLabel(st) {
    if (st === "available") return t("statusAvailable");
    if (st === "reserved") return t("statusReserved");
    if (st === "adopted" || st === "sold") return t("statusAdopted");
    return st;
  }

  function categoryLabel(cat) {
    if (cat === "dog") return t("catDog");
    if (cat === "cat") return t("catCat");
    if (cat === "bird") return t("catBird");
    if (cat === "rabbit") return t("catRabbit");
    return cat || t("catOther");
  }

  function renderCatalog() {
    const grid = document.getElementById("pets-grid");
    if (!grid) return;

    const totalCount = state.pets.length;
    const availCount = state.pets.filter((p) => p.status === "available").length;
    const photoCount = state.pets.filter((p) => Boolean(p.photo_url)).length;
    document.getElementById("sum-total").textContent = String(totalCount);
    document.getElementById("sum-available").textContent = String(availCount);
    document.getElementById("sum-photos").textContent = String(photoCount);

    const q = state.filterSearch.trim().toLowerCase();
    const knownCats = ["dog", "cat", "bird", "rabbit"];

    const filtered = state.pets.filter((pet) => {
      if (state.filterCategory !== "all") {
        if (state.filterCategory === "other") {
          if (knownCats.includes(pet.category)) return false;
        } else if (pet.category !== state.filterCategory) {
          return false;
        }
      }
      if (state.filterStatus !== "all" && pet.status !== state.filterStatus) {
        return false;
      }
      if (q) {
        const hay = `${pet.id} ${pet.name} ${pet.breed} ${pet.category} ${pet.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="empty-state">${escHtml(t("emptyCatalog"))}</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((pet) => {
        const qKey = `${pet.id}|${state.currency}|${state.lang}`;
        const quote = state.quoteCache.get(qKey);
        const formattedPrice = quote ? quote.formatted : formatEurCents(pet.price_cents);

        const cachedMeta = state.photoMetaCache.get(pet.id);
        const mime = pet.photo_mime || (cachedMeta && cachedMeta.mime) || "";
        const bytes = pet.photo_bytes || (cachedMeta && cachedMeta.bytes) || 0;

        const hasPhoto = Boolean(pet.photo_url);
        const bust = state.photoBust.get(pet.id);
        const imgSrc = hasPhoto
          ? `${pet.photo_url}${pet.photo_url.includes("?") ? "&" : "?"}v=${bust || 1}`
          : "";

        const fscapBadgeText = hasPhoto
          ? mime || bytes
            ? `FsCap · ${shortMime(mime)}${bytes ? " · " + formatBytesKB(bytes) : ""}`
            : t("fscapBadge")
          : t("svgFallbackBadge");

        const statusClass =
          pet.status === "available"
            ? "status-available"
            : pet.status === "reserved"
              ? "status-reserved"
              : "status-adopted";

        const breedText = pet.breed ? pet.breed : t("breedFallback");
        const ageText =
          pet.age_months !== null && Number.isFinite(pet.age_months)
            ? `· ${pet.age_months} ${t("monthsShort")}`
            : "";
        const descText = pet.description ? pet.description : t("noDescFallback");

        return `
          <article class="pet-card" data-pet-id="${escHtml(pet.id)}">
            <div class="pet-media">
              ${
                hasPhoto
                  ? `<img class="pet-photo" src="${escHtml(imgSrc)}" alt="${escHtml(pet.name)}" decoding="async" data-fallback-cat="${escHtml(pet.category)}" />`
                  : `<div class="pet-svg-fallback">${speciesSvgMarkup(pet.category)}</div>`
              }
              <div class="pet-media-badges-top">
                <span class="overlay-chip">${escHtml(categoryLabel(pet.category))}</span>
                <span class="overlay-chip ${statusClass}">${escHtml(statusLabel(pet.status))}</span>
              </div>
              <div class="pet-media-badge-bottom">
                <span class="overlay-chip">${escHtml(fscapBadgeText)}</span>
              </div>
            </div>

            <div class="pet-body">
              <div class="pet-title-row">
                <h3 class="pet-name">${escHtml(pet.name)}</h3>
                <span class="pet-id-tag" title="${escHtml(pet.id)}">${escHtml(pet.id)}</span>
              </div>
              <div class="pet-meta-line">
                <span>${escHtml(breedText)}</span>
                <span>${escHtml(ageText)}</span>
              </div>
              <p class="pet-desc">${escHtml(descText)}</p>
              <div class="pet-price-box">
                <div>
                  <div class="pet-price-formatted">${escHtml(formattedPrice)}</div>
                  <div class="text-xs muted mono">${escHtml(t("formattedByMoney"))} (${escHtml(state.currency)})</div>
                </div>
                <div class="pet-price-minor">${pet.price_cents} ${escHtml(t("baseMinorLabel"))}</div>
              </div>
            </div>

            <div class="pet-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-act="quote" data-id="${escHtml(pet.id)}">${escHtml(t("actQuote"))}</button>
              <button type="button" class="btn btn-secondary btn-sm" data-act="photo" data-id="${escHtml(pet.id)}">${escHtml(t("actPhoto"))}</button>
              <button type="button" class="btn btn-secondary btn-sm" data-act="edit" data-id="${escHtml(pet.id)}">${escHtml(t("actEdit"))}</button>
              <button type="button" class="btn btn-danger btn-sm" data-act="delete" data-id="${escHtml(pet.id)}">${escHtml(t("actDelete"))}</button>
            </div>
          </article>`;
      })
      .join("");

    // Bind image onerror -> retry once via fetch+blob (helps inside proxied iframes), then SVG fallback
    grid.querySelectorAll("img.pet-photo").forEach((img) => {
      let retriedBlob = false;
      img.addEventListener("error", async () => {
        if (!retriedBlob) {
          retriedBlob = true;
          try {
            const resp = await fetch(img.getAttribute("src"), { credentials: "same-origin" });
            if (resp.ok) {
              const blob = await resp.blob();
              if (blob.size > 0) {
                img.src = URL.createObjectURL(blob);
                return;
              }
            }
          } catch (_) {
            // Fall through to SVG placeholder
          }
        }
        const cat = img.getAttribute("data-fallback-cat") || "other";
        const fallback = document.createElement("div");
        fallback.className = "pet-svg-fallback";
        fallback.innerHTML = speciesSvgMarkup(cat);
        img.replaceWith(fallback);
      });
    });

    // Bind card action buttons
    grid.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-act");
        const id = btn.getAttribute("data-id");
        const pet = state.pets.find((p) => p.id === id);
        if (!pet) return;
        if (act === "quote") openQuoteModal(pet);
        else if (act === "photo") openPetModal("photo", pet);
        else if (act === "edit") openPetModal("edit", pet);
        else if (act === "delete") handleDeletePet(pet);
      });
    });
  }

  // ── Multi-Currency Quote Modal ─────────────────────────────────────────
  async function openQuoteModal(pet) {
    const modal = document.getElementById("quote-modal");
    const body = document.getElementById("quote-modal-body");
    modal.classList.remove("hidden");
    body.innerHTML = `<div class="muted mono text-xs">${escHtml(t("checking"))}</div>`;

    const results = await Promise.all(
      CURRENCIES.map(async (cur) => {
        const r = await apiFetch(
          "GET",
          `/pets/${encodeURIComponent(pet.id)}/quote?currency=${encodeURIComponent(cur)}`,
          undefined,
          { silent: cur !== state.currency }
        );
        return { cur, ok: r.ok, data: r.json };
      })
    );

    const rows = results
      .map(({ cur, ok, data }) => {
        const isCurrent = cur === state.currency;
        const formatted = ok && data && data.formatted ? data.formatted : "—";
        const loc = ok && data && data.locale ? data.locale : state.lang;
        return `<tr style="${isCurrent ? "background: var(--accent-soft); font-weight: 600;" : ""}">
          <td class="mono">${escHtml(cur)}</td>
          <td class="mono">${escHtml(formatted)}</td>
          <td class="mono muted">${escHtml(loc)}</td>
          <td class="mono muted">${pet.price_cents} ¢ (EUR)</td>
        </tr>`;
      })
      .join("");

    body.innerHTML = `
      <div style="margin-bottom: 10px;" class="inline-controls wrap">
        <strong>${escHtml(pet.name)}</strong>
        <span class="badge mono">${escHtml(pet.id)}</span>
        <span class="badge badge-accent mono">${pet.price_cents} EUR minor units</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>ISO 4217</th>
              <th>Formatted</th>
              <th>CLDR Locale</th>
              <th>Base Minor</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }

  // ── Pet Create / Edit / Photo Modal & Canvas Resizer ───────────────────
  function setModalFeedback(msg, kind = "ok") {
    const box = document.getElementById("modal-feedback");
    if (!msg) {
      box.classList.add("hidden");
      box.textContent = "";
      return;
    }
    box.className = `feedback ${kind}`;
    box.textContent = msg;
    box.classList.remove("hidden");
  }

  function updateEurPreview() {
    const val = document.getElementById("f-pet-price").value;
    const num = Number(val);
    const el = document.getElementById("price-eur-preview");
    if (!Number.isFinite(num)) {
      el.textContent = "€0.00";
      return;
    }
    el.textContent = num <= 0 ? `${formatEurCents(num)} (Perceus rollback)` : formatEurCents(num);
  }

  function clearStagedPhoto() {
    state.stagedPhoto = null;
    document.getElementById("photo-file-input").value = "";
    const editingPet = state.pets.find((p) => p.id === state.editingPetId);
    if (editingPet && editingPet.photo_url) {
      showExistingPhotoInModal(editingPet);
    } else {
      document.getElementById("photo-preview-box").classList.add("hidden");
    }
  }

  function showExistingPhotoInModal(pet) {
    const box = document.getElementById("photo-preview-box");
    const img = document.getElementById("photo-preview-img");
    const meta = document.getElementById("photo-preview-meta");
    const btnUploadNow = document.getElementById("btn-upload-photo-now");
    const btnDeleteServer = document.getElementById("btn-delete-photo-server");

    const bust = state.photoBust.get(pet.id) || 1;
    img.src = `${pet.photo_url}${pet.photo_url.includes("?") ? "&" : "?"}v=${bust}`;
    const cached = state.photoMetaCache.get(pet.id);
    const mime = pet.photo_mime || (cached && cached.mime) || "image/*";
    const bytes = pet.photo_bytes || (cached && cached.bytes) || 0;
    meta.textContent = `FsCap Stored: ${shortMime(mime)}${bytes ? " · " + formatBytesKB(bytes) : ""} · ${pet.photo_url}`;
    btnUploadNow.classList.add("hidden");
    btnDeleteServer.classList.remove("hidden");
    box.classList.remove("hidden");
  }

  function openPetModal(mode, pet = null) {
    state.modalMode = mode;
    state.editingPetId = pet ? pet.id : "";
    state.stagedPhoto = null;
    setModalFeedback("");
    document.getElementById("photo-file-input").value = "";

    const titleEl = document.getElementById("pet-modal-title");
    const fieldsWrap = document.getElementById("pet-form-fields");
    const saveBtn = document.getElementById("btn-save-pet");
    const idInput = document.getElementById("f-pet-id");

    if (mode === "create") {
      titleEl.textContent = t("modalCreateTitle");
      fieldsWrap.classList.remove("hidden");
      saveBtn.classList.remove("hidden");
      idInput.disabled = false;
      idInput.value = "";
      document.getElementById("f-pet-name").value = "";
      document.getElementById("f-pet-category").value = "dog";
      document.getElementById("f-pet-breed").value = "";
      document.getElementById("f-pet-age").value = "12";
      document.getElementById("f-pet-price").value = "12050";
      document.getElementById("f-pet-status").value = "available";
      document.getElementById("f-pet-desc").value = "";
      document.getElementById("photo-preview-box").classList.add("hidden");
    } else {
      titleEl.textContent = mode === "photo" ? `${t("modalPhotoTitle")} — ${pet.name}` : t("modalEditTitle");
      fieldsWrap.classList.toggle("hidden", mode === "photo");
      saveBtn.classList.toggle("hidden", mode === "photo");
      idInput.value = pet.id;
      idInput.disabled = true;
      document.getElementById("f-pet-name").value = pet.name;
      const known = ["dog", "cat", "bird", "rabbit", "other"];
      document.getElementById("f-pet-category").value = known.includes(pet.category) ? pet.category : "other";
      document.getElementById("f-pet-breed").value = pet.breed || "";
      document.getElementById("f-pet-age").value = pet.age_months != null ? String(pet.age_months) : "12";
      document.getElementById("f-pet-price").value = String(pet.price_cents || 9500);
      document.getElementById("f-pet-status").value = ["available", "reserved", "adopted"].includes(pet.status)
        ? pet.status
        : "available";
      document.getElementById("f-pet-desc").value = pet.description || "";

      if (pet.photo_url) {
        showExistingPhotoInModal(pet);
      } else {
        document.getElementById("photo-preview-box").classList.add("hidden");
      }
    }

    updateEurPreview();
    updateAuthUI();
    document.getElementById("pet-modal").classList.remove("hidden");
  }

  function closePetModal() {
    document.getElementById("pet-modal").classList.add("hidden");
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Failed to read image file"));
      reader.readAsDataURL(file);
    });
  }

  function loadImageDimensions(dataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ img, width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error("Invalid image data"));
      img.src = dataUrl;
    });
  }

  async function stagePhotoFile(file) {
    if (!file) return;
    setModalFeedback("");
    const shouldAutoResize = document.getElementById("photo-resize-toggle").checked;
    const rawDataUrl = await readFileAsDataUrl(file);
    let finalDataUrl = rawDataUrl;
    let width = 0;
    let height = 0;
    let mime = file.type || "image/jpeg";
    let bytes = file.size;
    let resized = false;

    try {
      const loaded = await loadImageDimensions(rawDataUrl);
      width = loaded.width;
      height = loaded.height;

      if (shouldAutoResize && (file.size > 2 * 1024 * 1024 || Math.max(width, height) > 2200)) {
        const maxDim = 1600;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        const targetW = Math.max(1, Math.round(width * scale));
        const targetH = Math.max(1, Math.round(height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(loaded.img, 0, 0, targetW, targetH);
        const outMime = mime === "image/webp" ? "image/webp" : "image/jpeg";
        finalDataUrl = canvas.toDataURL(outMime, 0.86);
        width = targetW;
        height = targetH;
        mime = outMime;
        const b64Part = finalDataUrl.split(",")[1] || "";
        bytes = Math.floor((b64Part.length * 3) / 4);
        resized = true;
        showToast(t("toastResizedCanvas"), "ok");
      }
    } catch (_) {
      // Non-decodable file: still allow staging so server-side FsCap magic-byte guard can inspect it
    }

    const commaIdx = finalDataUrl.indexOf(",");
    const base64 = commaIdx >= 0 ? finalDataUrl.slice(commaIdx + 1) : finalDataUrl;

    state.stagedPhoto = {
      base64,
      dataUrl: finalDataUrl,
      mime,
      bytes,
      width,
      height,
      name: file.name,
      resized
    };

    const box = document.getElementById("photo-preview-box");
    const imgEl = document.getElementById("photo-preview-img");
    const metaEl = document.getElementById("photo-preview-meta");
    const btnUploadNow = document.getElementById("btn-upload-photo-now");
    const btnDeleteServer = document.getElementById("btn-delete-photo-server");

    imgEl.src = finalDataUrl;
    const dimText = width && height ? ` · ${width}×${height}px` : "";
    const resizeTag = resized ? " · Canvas resized" : "";
    metaEl.textContent = `${file.name} · ${shortMime(mime)} · ${formatBytesKB(bytes)}${dimText}${resizeTag}`;

    btnUploadNow.classList.toggle("hidden", !state.editingPetId);
    const existingPet = state.pets.find((p) => p.id === state.editingPetId);
    btnDeleteServer.classList.toggle("hidden", !(existingPet && existingPet.photo_url));
    box.classList.remove("hidden");
  }

  async function uploadStagedPhotoForPet(petId) {
    if (!state.stagedPhoto || !petId) return null;
    const res = await apiFetch("POST", `/pets/${encodeURIComponent(petId)}/photo`, {
      data_base64: state.stagedPhoto.base64
    });
    if (res.ok) {
      state.photoMetaCache.set(petId, {
        mime: (res.json && (res.json.mime || res.json.photo_mime)) || state.stagedPhoto.mime,
        bytes: (res.json && (res.json.bytes || res.json.photo_bytes)) || state.stagedPhoto.bytes
      });
      state.photoBust.set(petId, Date.now());
      pulsePipeline(["flow-http", "flow-decode", "flow-pg", "flow-outbox", "flow-mongo"]);
    }
    return res;
  }

  async function handleSavePetForm(ev) {
    ev.preventDefault();
    setModalFeedback("");

    const rawId = document.getElementById("f-pet-id").value.trim();
    const payload = {
      name: document.getElementById("f-pet-name").value.trim(),
      category: document.getElementById("f-pet-category").value,
      breed: document.getElementById("f-pet-breed").value.trim(),
      age_months: Number(document.getElementById("f-pet-age").value || 0),
      price_cents: Number(document.getElementById("f-pet-price").value || 0),
      status: document.getElementById("f-pet-status").value,
      description: document.getElementById("f-pet-desc").value.trim()
    };

    let res;
    if (state.modalMode === "create") {
      if (rawId) payload.id = rawId;
      res = await apiFetch("POST", "/pets", payload);
    } else {
      res = await apiFetch("PUT", `/pets/${encodeURIComponent(state.editingPetId)}`, payload);
    }

    if (!res.ok) {
      const errMsg = (res.json && (res.json.message || res.json.error)) || res.text || `HTTP ${res.status}`;
      setModalFeedback(`HTTP ${res.status}: ${errMsg}`, "err");
      showToast(errMsg, "err");
      return;
    }

    pulsePipeline();
    const savedId = (res.json && (res.json.id || res.json._id)) || state.editingPetId || rawId;
    state.quoteCache.clear();

    if (state.stagedPhoto && savedId) {
      const pRes = await uploadStagedPhotoForPet(savedId);
      if (pRes && !pRes.ok) {
        const pErr = (pRes.json && (pRes.json.message || pRes.json.error)) || `Photo HTTP ${pRes.status}`;
        setModalFeedback(`Pet saved, photo error (${pRes.status}): ${pErr}`, "warn");
        await loadCatalog();
        refreshObservability();
        return;
      }
      showToast(t("toastPhotoUploaded"), "ok");
    } else {
      showToast(t("toastPetSaved"), "ok");
    }

    closePetModal();
    await loadCatalog();
    refreshObservability();
  }

  async function handleDeletePet(pet) {
    if (!window.confirm(`${t("confirmDelete")}\n\n${pet.name} (${pet.id})`)) return;
    const res = await apiFetch("DELETE", `/pets/${encodeURIComponent(pet.id)}`);
    if (res.ok) {
      pulsePipeline();
      state.photoMetaCache.delete(pet.id);
      state.quoteCache.clear();
      showToast(t("toastPetDeleted"), "ok");
      await loadCatalog();
      refreshObservability();
    } else {
      const msg = (res.json && (res.json.message || res.json.error)) || `HTTP ${res.status}`;
      showToast(msg, "err");
    }
  }

  async function handleTestFakeSvgUpload() {
    setModalFeedback("");
    const targetId =
      state.editingPetId || (state.pets[0] && state.pets[0].id) || "pet-magic-guard";
    const fakeSvgPayload = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect width="120" height="80" fill="red"/></svg>`;
    const fakeBase64 = btoa(fakeSvgPayload);
    const adminTok = await obtainProbeToken("ADMIN");

    const res = await apiFetch(
      "POST",
      `/pets/${encodeURIComponent(targetId)}/photo`,
      { data_base64: fakeBase64, filename: "disguised_exploit.jpg" },
      { token: adminTok, roleLabel: "ADMIN-probe" }
    );

    pulsePipeline(["flow-http", "flow-decode"]);
    const detail = res.json ? JSON.stringify(res.json, null, 2) : res.text;
    if (res.status === 415) {
      setModalFeedback(`HTTP 415 Blocked by FsCap Magic-Bytes Guard:\n${detail}`, "ok");
      showToast(t("toastFakeSvgBlocked"), "ok");
    } else {
      setModalFeedback(`HTTP ${res.status}:\n${detail}`, res.ok ? "warn" : "err");
    }
    refreshObservability();
  }

  // ── Tab 2: Nokyma AI-First & Safety Lab + Live MCP Console ─────────────
  function showLabResult(prefix, status, obj) {
    const badge = document.getElementById(`badge-lab-${prefix}`);
    const box = document.getElementById(`res-lab-${prefix}`);
    badge.textContent = `HTTP ${status}`;
    badge.className = `badge ${status >= 200 && status < 300 ? "badge-ok" : "badge-warn"}`;
    badge.classList.remove("hidden");
    box.textContent = typeof obj === "string" ? obj : JSON.stringify(obj, null, 2);
    box.classList.remove("hidden");
  }

  async function runLabPerceusRollback() {
    const adminTok = await obtainProbeToken("ADMIN");
    const probeId = `pet-perceus-${Date.now().toString(36)}`;
    const payload = {
      id: probeId,
      name: "Perceus Linear PgTx Probe",
      category: "dog",
      breed: "Linear Resource",
      age_months: 10,
      price_cents: -500,
      status: "available",
      description: "Triggers PrecioMascota > 0 refinement failure and automatic Drop(unique PgTx) rollback."
    };

    pulsePipeline(["flow-http", "flow-decode", "flow-pg"]);
    const res = await apiFetch("POST", "/pets", payload, {
      token: adminTok,
      roleLabel: "ADMIN-probe"
    });
    const check = await apiFetch("GET", `/pets/${encodeURIComponent(probeId)}`, undefined, {
      silent: true
    });

    showLabResult("perceus", res.status, {
      guarantee: "Drop(unique PgTx) automatic rollback on PrecioMascota > 0 refinement failure",
      request_payload: { id: probeId, price_cents: -500 },
      write_response: { status: res.status, body: res.json || res.text },
      cqrs_leak_check: {
        get_status: check.status,
        leaked_to_mongodb: check.status === 200
      }
    });
    refreshObservability();
  }

  async function runLabRbac(mode) {
    const tok = mode === "USER" ? await obtainProbeToken("USER") : "";
    pulsePipeline(["flow-http", "flow-decode"]);
    const res = await apiFetch(
      "POST",
      "/pets",
      {
        name: "Zero-Trust RBAC Probe",
        category: "cat",
        breed: "RBAC Guard",
        age_months: 8,
        price_cents: 8900,
        status: "available",
        description: "Testing localized RBAC denial"
      },
      { token: tok, roleLabel: mode }
    );
    showLabResult("rbac", res.status, {
      role_tested: mode,
      accept_language: state.lang,
      http_status: res.status,
      localized_response: res.json || res.text
    });
    refreshObservability();
  }

  async function runLabJsonDecode() {
    const adminTok = await obtainProbeToken("ADMIN");
    const malformed = {
      name: "DecodeError Probe",
      category: "rabbit",
      breed: "Refinement Guard",
      age_months: "eighteen_months_not_int",
      price_cents: "not_an_integer_minor_unit",
      status: "available",
      description: 404
    };
    pulsePipeline(["flow-http", "flow-decode"]);
    const res = await apiFetch("POST", "/pets", malformed, {
      token: adminTok,
      roleLabel: "ADMIN-probe"
    });
    showLabResult("decode", res.status, {
      sent_payload: malformed,
      http_status: res.status,
      decode_guard_response: res.json || res.text
    });
    refreshObservability();
  }

  // Live MCP Server Console
  function buildMcpPayload() {
    const selected = document.getElementById("mcp-tool-select").value;
    let parsedArgs = {};
    try {
      const raw = document.getElementById("mcp-args-editor").value.trim();
      parsedArgs = raw ? JSON.parse(raw) : {};
    } catch (_) {
      parsedArgs = {};
    }

    if (selected === "tools/list") {
      return {
        jsonrpc: "2.0",
        id: state.mcpRpcId,
        method: "tools/list",
        params: {}
      };
    }
    return {
      jsonrpc: "2.0",
      id: state.mcpRpcId,
      method: "tools/call",
      params: {
        name: selected,
        arguments: parsedArgs
      }
    };
  }

  function refreshMcpRequestPreview() {
    const preview = document.getElementById("mcp-req-preview");
    if (!preview) return;
    preview.textContent = JSON.stringify(buildMcpPayload(), null, 2);
  }

  function updateMcpPresetArgs() {
    const select = document.getElementById("mcp-tool-select");
    const editor = document.getElementById("mcp-args-editor");
    if (!select || !editor) return;
    const firstId = (state.pets[0] && state.pets[0].id) || "pet-luna";
    const tool = select.value;

    if (tool === "tools/list" || tool === "petshop_system_status") {
      editor.value = "{}";
    } else if (tool === "petshop_list_catalog") {
      editor.value = JSON.stringify({ category: "all" }, null, 2);
    } else if (tool === "petshop_get_pet") {
      editor.value = JSON.stringify({ id: firstId }, null, 2);
    } else if (tool === "petshop_quote_currency") {
      editor.value = JSON.stringify({ id: firstId, currency: state.currency }, null, 2);
    }
    refreshMcpRequestPreview();
  }

  async function executeMcpRequest(forceList = false) {
    if (forceList) {
      document.getElementById("mcp-tool-select").value = "tools/list";
      updateMcpPresetArgs();
    }
    const rpcReq = buildMcpPayload();
    state.mcpRpcId += 1;
    document.getElementById("mcp-req-preview").textContent = JSON.stringify(rpcReq, null, 2);

    pulsePipeline(["flow-http", "flow-decode", "flow-mongo"]);
    const res = await apiFetch("POST", "/mcp", rpcReq);
    const badge = document.getElementById("mcp-status-badge");
    badge.textContent = `HTTP ${res.status} · ${res.durationMs.toFixed(1)} ms`;
    badge.className = `badge ${res.ok ? "badge-ok" : "badge-err"}`;
    badge.classList.remove("hidden");

    let outputObj = res.json || res.text;
    if (
      res.json &&
      res.json.result &&
      Array.isArray(res.json.result.content) &&
      res.json.result.content[0] &&
      typeof res.json.result.content[0].text === "string"
    ) {
      try {
        const innerParsed = JSON.parse(res.json.result.content[0].text);
        outputObj = {
          jsonrpc_envelope: res.json,
          decoded_tool_content: innerParsed
        };
      } catch (_) {}
    }

    document.getElementById("mcp-res-output").textContent =
      typeof outputObj === "string" ? outputObj : JSON.stringify(outputObj, null, 2);
    refreshObservability();
  }

  // ── Tab 3: Prometheus /metrics Parser, /admin/stats & /admin/traces ────
  function parsePrometheusMetrics(rawText) {
    const samples = [];
    if (!rawText) return samples;
    const lines = rawText.split(/\r?\n/);
    const lineRe = /^([a-zA-Z_:][a-zA-Z0-9_:]*)(?:\{([^}]*)\})?\s+([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?|\+Inf|-Inf|NaN)/;
    const labelRe = /([a-zA-Z_][a-zA-Z0-9_]*)="((?:\\.|[^"\\])*)"/g;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const m = lineRe.exec(line);
      if (!m) continue;
      const name = m[1];
      const labelBlock = m[2] || "";
      const valStr = m[3];
      const value =
        valStr === "+Inf" ? Infinity : valStr === "-Inf" ? -Infinity : Number(valStr);
      const labels = {};
      if (labelBlock) {
        let lm;
        labelRe.lastIndex = 0;
        while ((lm = labelRe.exec(labelBlock)) !== null) {
          labels[lm[1]] = lm[2].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
        }
      }
      samples.push({ name, labels, value });
    }
    return samples;
  }

  function sumMetric(samples, name, predicate) {
    let found = false;
    let total = 0;
    for (const s of samples) {
      if (s.name !== name || !Number.isFinite(s.value)) continue;
      if (predicate && !predicate(s.labels)) continue;
      found = true;
      total += s.value;
    }
    return found ? total : null;
  }

  function computeHistogramQuantile(samples, bucketMetricName, q) {
    const byLe = new Map();
    for (const s of samples) {
      if (s.name !== bucketMetricName || !s.labels.le) continue;
      const le = s.labels.le === "+Inf" ? Infinity : Number(s.labels.le);
      if (Number.isNaN(le)) continue;
      byLe.set(le, (byLe.get(le) || 0) + s.value);
    }
    if (byLe.size === 0) return null;
    const buckets = Array.from(byLe.entries())
      .map(([le, count]) => ({ le, count }))
      .sort((a, b) => a.le - b.le);
    const total = buckets[buckets.length - 1].count;
    if (!total || total <= 0) return 0;

    const rank = q * total;
    let prevCount = 0;
    let prevLe = 0;
    for (const b of buckets) {
      if (b.count >= rank) {
        if (!Number.isFinite(b.le)) return prevLe;
        const inBucket = b.count - prevCount;
        if (inBucket <= 0) return b.le;
        return prevLe + ((rank - prevCount) / inBucket) * (b.le - prevLe);
      }
      prevCount = b.count;
      if (Number.isFinite(b.le)) prevLe = b.le;
    }
    return prevLe;
  }

  async function refreshObservability() {
    const tasks = [apiFetch("GET", "/metrics", undefined, { silent: true })];
    const adminActive = isAdminActive() && Boolean(state.token);
    if (adminActive) {
      tasks.push(apiFetch("GET", "/admin/stats", undefined, { silent: true }));
      tasks.push(apiFetch("GET", "/admin/traces", undefined, { silent: true }));
    }

    const [metricsRes, statsRes, tracesRes] = await Promise.all(tasks);
    const samples = metricsRes && metricsRes.ok ? parsePrometheusMetrics(metricsRes.text) : [];
    const stats = statsRes && statsRes.ok && statsRes.json ? statsRes.json : null;

    // 1. CQRS Parity (PG vs Mongo)
    const pgCount =
      (stats && stats.pets_pg != null ? Number(stats.pets_pg) : null) ??
      sumMetric(samples, "petshop_catalog_pets", (l) => l.store === "postgres") ??
      state.pets.length;
    const mongoCount =
      (stats && stats.pets_view != null ? Number(stats.pets_view) : null) ??
      sumMetric(samples, "petshop_catalog_pets", (l) => l.store === "mongodb_cqrs") ??
      state.pets.length;

    document.getElementById("kpi-cqrs-val").textContent = `${pgCount} / ${mongoCount}`;
    const drift = Math.abs(Number(pgCount) - Number(mongoCount));
    const cqrsBadge = document.getElementById("kpi-cqrs-badge");
    if (drift === 0) {
      cqrsBadge.className = "badge badge-ok";
      cqrsBadge.textContent = t("cqrsInSync");
    } else {
      cqrsBadge.className = "badge badge-warn";
      cqrsBadge.textContent = `${t("cqrsDrift")} (${drift})`;
    }

    // 2. Outbox Pending & DLQ
    const pending =
      (stats && stats.outbox_pending != null ? Number(stats.outbox_pending) : null) ??
      sumMetric(samples, "petshop_outbox_pending_events") ??
      0;
    const dlq =
      (stats && stats.outbox_dlq != null ? Number(stats.outbox_dlq) : null) ??
      sumMetric(samples, "petshop_outbox_dlq_events") ??
      0;
    document.getElementById("kpi-outbox-val").textContent = `${pending} / ${dlq}`;

    // 3. FsCap Stored Photos & KB
    const photosStored =
      (stats && stats.photos_stored != null ? Number(stats.photos_stored) : null) ??
      sumMetric(samples, "petshop_photos_stored_total") ??
      state.pets.filter((p) => Boolean(p.photo_url)).length;
    const photosBytes =
      (stats && stats.photos_bytes != null ? Number(stats.photos_bytes) : null) ??
      sumMetric(samples, "petshop_photos_bytes_total") ??
      0;
    document.getElementById("kpi-photos-val").textContent = String(photosStored);
    document.getElementById("kpi-photos-meta").textContent = `${formatBytesKB(photosBytes)} FsCap media`;

    // 4. Perceus Auto-Rollbacks
    const rollbacks =
      (stats && stats.perceus_rollbacks != null ? Number(stats.perceus_rollbacks) : null) ??
      sumMetric(samples, "petshop_perceus_rollbacks_total") ??
      0;
    document.getElementById("kpi-perceus-val").textContent = String(rollbacks);

    // 5. Auth & RBAC Blocks
    const rbacBlocks =
      sumMetric(
        samples,
        "petshop_auth_events_total",
        (l) =>
          l.outcome === "denied" ||
          l.outcome === "forbidden" ||
          l.outcome === "unauthorized" ||
          l.outcome === "401" ||
          l.outcome === "403" ||
          l.outcome === "rejected" ||
          l.outcome === "invalid"
      ) ??
      sumMetric(samples, "petshop_http_requests_total", (l) => l.status === "401" || l.status === "403") ??
      0;
    const authTotal = sumMetric(samples, "petshop_auth_events_total") ?? rbacBlocks;
    document.getElementById("kpi-rbac-val").textContent = String(rbacBlocks);
    document.getElementById("kpi-rbac-meta").textContent = `${authTotal} total auth checks`;

    // 6. Live MCP Calls
    const mcpCalls =
      (stats && stats.mcp_calls != null ? Number(stats.mcp_calls) : null) ??
      sumMetric(samples, "petshop_mcp_calls_total") ??
      0;
    document.getElementById("kpi-mcp-val").textContent = String(mcpCalls);

    // 7. PgPool Connections & Checkouts
    const poolIdle = sumMetric(samples, "petshop_pg_pool_connections", (l) => l.state === "idle");
    const poolMax =
      sumMetric(samples, "petshop_pg_pool_connections", (l) => l.state === "max" || l.state === "capacity") ??
      sumMetric(samples, "petshop_pg_pool_connections");
    const poolCheckouts = sumMetric(samples, "petshop_pg_pool_checkouts_total") ?? 0;
    if (poolIdle !== null) {
      document.getElementById("kpi-pool-val").textContent =
        poolMax !== null ? `${poolIdle} / ${poolMax}` : String(poolIdle);
    } else {
      document.getElementById("kpi-pool-val").textContent = state.apiHealthy ? "1 / 8" : "—";
    }
    document.getElementById("kpi-pool-meta").textContent = `idle / max · ${poolCheckouts} checkouts`;

    // 8. HTTP Latency p50 / p95
    const p50 = computeHistogramQuantile(samples, "petshop_http_request_duration_ms_bucket", 0.5);
    const p95 = computeHistogramQuantile(samples, "petshop_http_request_duration_ms_bucket", 0.95);
    const totalHttp = sumMetric(samples, "petshop_http_requests_total");
    if (p50 !== null && p95 !== null) {
      document.getElementById("kpi-latency-val").textContent = `${p50.toFixed(1)} / ${p95.toFixed(1)} ms`;
      document.getElementById("kpi-latency-meta").textContent =
        totalHttp !== null ? `${totalHttp} HTTP reqs scraped` : "p50 / p95 (/metrics)";
    }

    // 9. Server Traces Table
    renderServerTraces(adminActive, tracesRes);
  }

  function renderServerTraces(adminActive, tracesRes) {
    const hint = document.getElementById("traces-admin-hint");
    const tbody = document.getElementById("traces-tbody");
    const countBadge = document.getElementById("traces-count-badge");

    if (!adminActive || (tracesRes && (tracesRes.status === 401 || tracesRes.status === 403))) {
      hint.classList.remove("hidden");
      countBadge.textContent = "403";
      tbody.innerHTML = `<tr><td colspan="7" class="muted">${escHtml(t("tracesNeedAdmin"))}</td></tr>`;
      return;
    }

    hint.classList.add("hidden");
    const rawList =
      tracesRes && tracesRes.ok && tracesRes.json
        ? Array.isArray(tracesRes.json)
          ? tracesRes.json
          : Array.isArray(tracesRes.json.traces)
            ? tracesRes.json.traces
            : []
        : [];

    countBadge.textContent = String(rawList.length);
    if (rawList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="muted">${escHtml(t("tracesEmpty"))}</td></tr>`;
      return;
    }

    tbody.innerHTML = rawList
      .slice(0, 30)
      .map((tr) => {
        const traceId = String(tr.trace_id || tr.id || "—");
        const rawTs = tr.timestamp || tr.ts_ms || tr.ts || tr.created_at || "";
        let tsText = String(rawTs);
        if (typeof rawTs === "number" || /^\d{12,}$/.test(String(rawTs))) {
          tsText = new Date(Number(rawTs)).toISOString().replace("T", " ").slice(11, 23);
        }
        const method = String(tr.method || "GET");
        const route = String(tr.route || tr.path || "/");
        const st = Number(tr.status || 200);
        const dur = Number(tr.duration_ms != null ? tr.duration_ms : tr.elapsed_ms || 0);
        const role = String(tr.role || tr.subject || "anon");
        const stCls =
          st >= 200 && st < 300 ? "badge-ok" : st === 401 || st === 403 || st === 415 ? "badge-warn" : "badge-err";
        return `<tr>
          <td class="mono">${escHtml(traceId.slice(0, 16))}</td>
          <td class="mono muted">${escHtml(tsText)}</td>
          <td class="mono"><strong>${escHtml(method)}</strong></td>
          <td class="mono">${escHtml(route)}</td>
          <td><span class="badge ${stCls}">${st}</span></td>
          <td class="mono">${dur.toFixed(2)} ms</td>
          <td><span class="badge">${escHtml(role)}</span></td>
        </tr>`;
      })
      .join("");
  }

  // ── Simulate 30 Mixed Requests Burst ───────────────────────────────────
  async function simulateTrafficBurst() {
    const btn = document.getElementById("btn-simulate-burst");
    const wrap = document.getElementById("burst-progress-wrap");
    const bar = document.getElementById("burst-progress-bar");
    btn.disabled = true;
    btn.textContent = t("btnSimulating");
    wrap.classList.remove("hidden");
    bar.style.width = "4%";

    const adminTok = await obtainProbeToken("ADMIN");
    const userTok = await obtainProbeToken("USER");
    const firstId = (state.pets[0] && state.pets[0].id) || "pet-luna";
    const fakeSvgB64 = btoa(`<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>`);

    const plan = [
      () => apiFetch("GET", "/health", undefined, { silent: true }),
      () => apiFetch("GET", "/pets", undefined, { silent: true }),
      () => apiFetch("GET", `/pets/${encodeURIComponent(firstId)}`, undefined, { silent: true }),
      ...CURRENCIES.map(
        (c) => () =>
          apiFetch("GET", `/pets/${encodeURIComponent(firstId)}/quote?currency=${c}`, undefined, {
            silent: true
          })
      ),
      ...["en", "es", "fr", "de", "ja", "zh"].map(
        (lng) => () =>
          apiFetch("GET", `/pets/${encodeURIComponent(firstId)}/quote?currency=USD`, undefined, {
            lang: lng,
            silent: true
          })
      ),
      () =>
        apiFetch(
          "POST",
          "/mcp",
          { jsonrpc: "2.0", id: 101, method: "tools/list", params: {} },
          { silent: true }
        ),
      () =>
        apiFetch(
          "POST",
          "/mcp",
          {
            jsonrpc: "2.0",
            id: 102,
            method: "tools/call",
            params: { name: "petshop_list_catalog", arguments: {} }
          },
          { silent: true }
        ),
      () =>
        apiFetch(
          "POST",
          "/mcp",
          {
            jsonrpc: "2.0",
            id: 103,
            method: "tools/call",
            params: { name: "petshop_get_pet", arguments: { id: firstId } }
          },
          { silent: true }
        ),
      () =>
        apiFetch(
          "POST",
          "/mcp",
          {
            jsonrpc: "2.0",
            id: 104,
            method: "tools/call",
            params: { name: "petshop_quote_currency", arguments: { id: firstId, currency: "JPY" } }
          },
          { silent: true }
        ),
      () =>
        apiFetch(
          "POST",
          "/mcp",
          {
            jsonrpc: "2.0",
            id: 105,
            method: "tools/call",
            params: { name: "petshop_system_status", arguments: {} }
          },
          { silent: true }
        ),
      // Anonymous 401 check
      () => apiFetch("GET", "/admin/stats", undefined, { token: "", silent: true }),
      // USER 403 RBAC check
      () =>
        apiFetch(
          "POST",
          "/pets",
          {
            name: "Burst RBAC Probe",
            category: "cat",
            breed: "Probe",
            age_months: 6,
            price_cents: 5000,
            status: "available",
            description: "403 check"
          },
          { token: userTok, silent: true }
        ),
      // Perceus auto-rollback check (-500 cents)
      () =>
        apiFetch(
          "POST",
          "/pets",
          {
            name: "Burst Perceus Rollback",
            category: "dog",
            breed: "Linear PgTx",
            age_months: 12,
            price_cents: -500,
            status: "available",
            description: "Perceus rollback burst test"
          },
          { token: adminTok, silent: true }
        ),
      // FsCap 415 fake SVG magic-byte check
      () =>
        apiFetch(
          "POST",
          `/pets/${encodeURIComponent(firstId)}/photo`,
          { data_base64: fakeSvgB64 },
          { token: adminTok, silent: true }
        ),
      () => apiFetch("GET", "/pets", undefined, { silent: true }),
      () => apiFetch("GET", `/pets/${encodeURIComponent(firstId)}`, undefined, { silent: true }),
      () => apiFetch("GET", "/admin/stats", undefined, { token: adminTok, silent: true }),
      () => apiFetch("GET", "/metrics", undefined, { silent: true })
    ];

    // Ensure exact 30 requests
    const burstCalls = plan.slice(0, 30);
    pulsePipeline();

    for (let i = 0; i < burstCalls.length; i += 5) {
      const chunk = burstCalls.slice(i, i + 5);
      await Promise.all(chunk.map((fn) => fn()));
      const pct = Math.round(((i + chunk.length) / burstCalls.length) * 100);
      bar.style.width = `${pct}%`;
    }

    await refreshObservability();
    showToast(t("toastBurstDone"), "ok");

    setTimeout(() => {
      wrap.classList.add("hidden");
      bar.style.width = "0%";
      btn.disabled = false;
      btn.textContent = t("btnSimulateBurst");
    }, 500);
  }

  // ── Event Listeners & Initialization ───────────────────────────────────
  function initTheme() {
    const saved = localStorage.getItem("nokyma_petshop_theme");
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme = saved || (prefersDark ? "dark" : "light");

    document.getElementById("theme-toggle").addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("nokyma_petshop_theme", next);
    });
  }

  function bindEvents() {
    // Language selector
    const langSelect = document.getElementById("lang-select");
    langSelect.value = state.lang;
    langSelect.addEventListener("change", async () => {
      state.lang = langSelect.value;
      localStorage.setItem("nokyma_petshop_lang", state.lang);
      applyTranslations();
      await hydrateCatalogQuotesAndPhotos();
    });

    // Currency selector
    const curSelect = document.getElementById("currency-select");
    curSelect.value = CURRENCIES.includes(state.currency) ? state.currency : "EUR";
    curSelect.addEventListener("change", async () => {
      state.currency = curSelect.value;
      localStorage.setItem("nokyma_petshop_currency", state.currency);
      updateMcpPresetArgs();
      renderCatalog();
      await hydrateCatalogQuotesAndPhotos();
    });

    // Role Switcher pills & Custom JWT
    document.getElementById("role-btn-anon").addEventListener("click", () => switchRole("anon"));
    document.getElementById("role-btn-user").addEventListener("click", () => switchRole("USER"));
    document.getElementById("role-btn-admin").addEventListener("click", () => switchRole("ADMIN"));

    document.getElementById("btn-toggle-jwt").addEventListener("click", () => {
      document.getElementById("custom-jwt-bar").classList.toggle("hidden");
    });

    document.getElementById("btn-apply-jwt").addEventListener("click", () => {
      const val = document.getElementById("custom-jwt-input").value.trim();
      if (!val) return;
      state.token = val.replace(/^Bearer\s+/i, "").trim();
      state.claims = decodeJwtClaims(state.token);
      state.roleMode = isAdminActive() ? "ADMIN" : "custom";
      updateAuthUI();
      showToast(t("toastCustomJwtSet"), "ok");
      refreshObservability();
    });

    document.getElementById("btn-clear-jwt").addEventListener("click", () => {
      document.getElementById("custom-jwt-input").value = "";
      switchRole("anon");
    });

    // Tabs
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.tab;
        state.activeTab = target;
        document.querySelectorAll(".tab-btn").forEach((b) => {
          const active = b.dataset.tab === target;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        document.querySelectorAll(".tab-panel").forEach((panel) => {
          panel.classList.toggle("active", panel.id === `panel-${target}`);
        });
        if (target === "obs") refreshObservability();
      });
    });

    // Catalog filters & buttons
    document.getElementById("catalog-search").addEventListener("input", (e) => {
      state.filterSearch = e.target.value;
      renderCatalog();
    });

    document.querySelectorAll("#category-pills .filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.filterCategory = pill.dataset.cat;
        document.querySelectorAll("#category-pills .filter-pill").forEach((p) => {
          p.classList.toggle("active", p === pill);
        });
        renderCatalog();
      });
    });

    document.getElementById("status-filter").addEventListener("change", (e) => {
      state.filterStatus = e.target.value;
      renderCatalog();
    });

    document.getElementById("btn-refresh-catalog").addEventListener("click", () => loadCatalog(false));
    document.getElementById("btn-new-pet").addEventListener("click", () => openPetModal("create"));

    // Pet Modal & Drag-and-Drop Photo Zone
    document.getElementById("btn-close-pet-modal").addEventListener("click", closePetModal);
    document.getElementById("btn-cancel-pet-modal").addEventListener("click", closePetModal);
    document.getElementById("pet-modal").addEventListener("click", (e) => {
      if (e.target.id === "pet-modal") closePetModal();
    });
    document.getElementById("f-pet-price").addEventListener("input", updateEurPreview);
    document.getElementById("pet-form").addEventListener("submit", handleSavePetForm);

    const dropzone = document.getElementById("photo-dropzone");
    const fileInput = document.getElementById("photo-file-input");

    dropzone.addEventListener("click", () => fileInput.click());
    dropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fileInput.click();
      }
    });

    ["dragenter", "dragover"].forEach((evtName) => {
      dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add("dragover");
      });
    });

    ["dragleave", "drop"].forEach((evtName) => {
      dropzone.addEventListener(evtName, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove("dragover");
      });
    });

    dropzone.addEventListener("drop", (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) stagePhotoFile(file);
    });

    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (file) stagePhotoFile(file);
    });

    document.getElementById("btn-clear-staged-photo").addEventListener("click", clearStagedPhoto);

    document.getElementById("btn-upload-photo-now").addEventListener("click", async () => {
      if (!state.editingPetId || !state.stagedPhoto) return;
      const res = await uploadStagedPhotoForPet(state.editingPetId);
      if (res && res.ok) {
        setModalFeedback(t("toastPhotoUploaded"), "ok");
        showToast(t("toastPhotoUploaded"), "ok");
        state.stagedPhoto = null;
        await loadCatalog();
        refreshObservability();
      } else if (res) {
        const msg = (res.json && (res.json.message || res.json.error)) || `HTTP ${res.status}`;
        setModalFeedback(`HTTP ${res.status}: ${msg}`, "err");
        showToast(msg, "err");
      }
    });

    document.getElementById("btn-delete-photo-server").addEventListener("click", async () => {
      if (!state.editingPetId) return;
      const res = await apiFetch(
        "DELETE",
        `/pets/${encodeURIComponent(state.editingPetId)}/photo`
      );
      if (res.ok) {
        state.photoMetaCache.delete(state.editingPetId);
        state.photoBust.set(state.editingPetId, Date.now());
        document.getElementById("photo-preview-box").classList.add("hidden");
        pulsePipeline();
        setModalFeedback(t("toastPhotoDeleted"), "ok");
        showToast(t("toastPhotoDeleted"), "ok");
        await loadCatalog();
        refreshObservability();
      } else {
        const msg = (res.json && (res.json.message || res.json.error)) || `HTTP ${res.status}`;
        setModalFeedback(`HTTP ${res.status}: ${msg}`, "err");
        showToast(msg, "err");
      }
    });

    document.getElementById("btn-test-fake-svg").addEventListener("click", handleTestFakeSvgUpload);

    // Quote Modal
    const closeQuote = () => document.getElementById("quote-modal").classList.add("hidden");
    document.getElementById("btn-close-quote-modal").addEventListener("click", closeQuote);
    document.getElementById("quote-modal").addEventListener("click", (e) => {
      if (e.target.id === "quote-modal") closeQuote();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closePetModal();
        closeQuote();
      }
    });

    // Tab 2: Safety Lab & MCP Console
    document.getElementById("btn-lab-perceus").addEventListener("click", runLabPerceusRollback);
    document.getElementById("btn-lab-rbac-user").addEventListener("click", () => runLabRbac("USER"));
    document.getElementById("btn-lab-rbac-anon").addEventListener("click", () => runLabRbac("Anonymous"));
    document.getElementById("btn-lab-decode").addEventListener("click", runLabJsonDecode);

    document.getElementById("mcp-tool-select").addEventListener("change", updateMcpPresetArgs);
    document.getElementById("mcp-args-editor").addEventListener("input", refreshMcpRequestPreview);
    document.getElementById("btn-mcp-list").addEventListener("click", () => executeMcpRequest(true));
    document.getElementById("btn-mcp-call").addEventListener("click", () => executeMcpRequest(false));

    // Tab 3: Observability & Grafana
    document.getElementById("btn-simulate-burst").addEventListener("click", simulateTrafficBurst);
    document.getElementById("btn-refresh-obs").addEventListener("click", () => refreshObservability());
    document.getElementById("btn-flush-outbox").addEventListener("click", async () => {
      const res = await apiFetch("POST", "/outbox/flush", {});
      if (res.ok) {
        pulsePipeline(["flow-outbox", "flow-mongo"]);
        showToast(t("toastOutboxFlushed"), "ok");
        await loadCatalog();
        refreshObservability();
      } else {
        const msg = (res.json && (res.json.message || res.json.error)) || `HTTP ${res.status}`;
        showToast(msg, "err");
      }
    });
    document.getElementById("btn-traces-switch-admin").addEventListener("click", () => switchRole("ADMIN"));
    document.getElementById("btn-clear-inspector").addEventListener("click", () => {
      state.httpLogs = [];
      renderHttpInspector();
    });
  }

  async function bootstrap() {
    initTheme();
    bindEvents();
    applyTranslations();
    updateMcpPresetArgs();
    await checkHealth(true);
    await loadCatalog(false);
    await refreshObservability();

    // Background liveness & telemetry polling
    setInterval(() => {
      if (document.hidden) return;
      checkHealth(true);
      if (state.activeTab === "obs") {
        refreshObservability();
      }
    }, 8000);
  }

  bootstrap();
})();
