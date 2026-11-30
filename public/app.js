const API = "/api";
let vlessServers = [];
let isAuthenticated = false;
let selectedCountry = "ALL";
let searchQuery = "";
let toastTimer = null;

// ទង់ជាតិប្រទេស (SVG)
const COUNTRY_FLAGS = {
  KH: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Cambodia"><rect width="30" height="20" fill="#032ea1"/><rect y="5" width="30" height="10" fill="#e00025"/><path fill="#ffffff" d="M7 13h16v1.5H7zm2-3h2v3H9zm3-2h2v5h-2zm3-2.5h2V13h-2zm3 2.5h2v5h-2zm3 2h2v3h-2z"/></svg>`,
  SG: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Singapore"><rect width="30" height="10" fill="#ef3340"/><rect y="10" width="30" height="10" fill="#ffffff"/><circle cx="8.5" cy="5" r="3.4" fill="#ffffff"/><circle cx="10" cy="5" r="3.1" fill="#ef3340"/><circle cx="10.5" cy="3.6" r="0.8" fill="#ffffff"/><circle cx="12" cy="4.7" r="0.8" fill="#ffffff"/><circle cx="11.5" cy="6.4" r="0.8" fill="#ffffff"/><circle cx="9.6" cy="6.4" r="0.8" fill="#ffffff"/><circle cx="9.1" cy="4.7" r="0.8" fill="#ffffff"/></svg>`,
  JP: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Japan"><rect width="30" height="20" fill="#ffffff"/><circle cx="15" cy="10" r="5.5" fill="#bc002d"/></svg>`,
  US: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="United States"><rect width="30" height="20" fill="#ffffff"/><rect y="0" width="30" height="1.54" fill="#b22234"/><rect y="3.08" width="30" height="1.54" fill="#b22234"/><rect y="6.15" width="30" height="1.54" fill="#b22234"/><rect y="9.23" width="30" height="1.54" fill="#b22234"/><rect y="12.31" width="30" height="1.54" fill="#b22234"/><rect y="15.38" width="30" height="1.54" fill="#b22234"/><rect y="18.46" width="30" height="1.54" fill="#b22234"/><rect width="12" height="10.77" fill="#3c3b6e"/></svg>`,
  TH: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Thailand"><rect width="30" height="20" fill="#a51931"/><rect y="3.33" width="30" height="13.34" fill="#ffffff"/><rect y="6.67" width="30" height="6.66" fill="#2d2a4a"/></svg>`,
  VN: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Vietnam"><rect width="30" height="20" fill="#da251d"/><polygon fill="#ffff00" points="15,4.5 16.7,9.5 22,9.5 17.7,12.6 19.3,17.6 15,14.5 10.7,17.6 12.3,12.6 8,9.5 13.3,9.5"/></svg>`,
  MY: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Malaysia"><rect width="30" height="20" fill="#ffffff"/><rect y="0" width="30" height="1.43" fill="#cc0001"/><rect y="2.86" width="30" height="1.43" fill="#cc0001"/><rect y="5.71" width="30" height="1.43" fill="#cc0001"/><rect y="8.57" width="30" height="1.43" fill="#cc0001"/><rect y="11.43" width="30" height="1.43" fill="#cc0001"/><rect y="14.29" width="30" height="1.43" fill="#cc0001"/><rect y="17.14" width="30" height="1.43" fill="#cc0001"/><rect width="15" height="11.43" fill="#010066"/><circle cx="7.5" cy="5.7" r="3.2" fill="#ffcc00"/><circle cx="8.6" cy="5.7" r="2.7" fill="#010066"/></svg>`,
  KR: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="South Korea"><rect width="30" height="20" fill="#ffffff"/><circle cx="15" cy="10" r="4.5" fill="#cd2e3a"/><path d="M10.5 10a2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 1 4.5 0 4.5 4.5 0 0 1-9 0z" fill="#0047a0"/></svg>`,
  GLOBE: `<svg class="flag-icon" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2" aria-label="Server"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/></svg>`
};

// ICONS ស្អាតៗ
const ICONS = {
  lock: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
  bolt: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.3"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  shield: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2.3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
  copy: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  qr: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 18v3"/></svg>`,
  import: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`
};

function showToast(message) {
  const toast = document.getElementById("toastNotification");
  const text = document.getElementById("toastText");
  if (!toast || !text) return;

  text.textContent = message;
  toast.hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 2200);
}

function normalizeCountryCode(countryValue) {
  const raw = String(countryValue || "").trim().toUpperCase();
  const aliasMap = {
    KH: "KH", CAMBODIA: "KH", KHM: "KH",
    SG: "SG", SINGAPORE: "SG", SGP: "SG",
    JP: "JP", JAPAN: "JP", JPN: "JP",
    US: "US", USA: "US", "UNITED STATES": "US", AMERICA: "US",
    TH: "TH", THAILAND: "TH", THA: "TH",
    VN: "VN", VIETNAM: "VN", "VIET NAM": "VN", VNM: "VN",
    MY: "MY", MALAYSIA: "MY", MYS: "MY",
    KR: "KR", KOREA: "KR", "SOUTH KOREA": "KR", KOR: "KR"
  };

  if (aliasMap[raw]) return aliasMap[raw];
  const matchedKey = Object.keys(aliasMap).find(key => raw.includes(key));
  return matchedKey ? aliasMap[matchedKey] : "GLOBE";
}

function getCountryFlagSVG(countryValue) {
  const code = normalizeCountryCode(countryValue);
  return COUNTRY_FLAGS[code] || COUNTRY_FLAGS.GLOBE;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function renderLockedState(container) {
  if (!container) return;
  container.innerHTML = `
    <div class="empty-box">
      <div class="lock-circle">${ICONS.lock}</div>
      <h3>តម្រូវឱ្យចូលគណនីជាមុន</h3>
      <p>សូមចុចប៊ូតុង <strong>«ចូលប្រើតាមរយៈ Telegram»</strong> ខាងលើ ដើម្បីបង្ហាញបញ្ជី Server VPN ទាំងអស់។</p>
    </div>
  `;
}

// ពិនិត្យគណនី TELEGRAM
async function loadProfile() {
  const loggedOut = document.getElementById("loggedOut");
  const loggedIn = document.getElementById("loggedIn");
  const message = document.getElementById("authMessage");

  try {
    const response = await fetch(`${API}/me`, {
      credentials: "same-origin",
      cache: "no-store"
    });

    if (!response.ok) throw new Error("Unable to check account");

    const data = await response.json();

    if (data.authenticated && data.user) {
      const user = data.user;
      isAuthenticated = true;

      if (loggedOut) loggedOut.hidden = true;
      if (loggedIn) loggedIn.hidden = false;

      const fullName = [user.first_name, user.last_name].filter(Boolean).join(" ") || "អ្នកប្រើប្រាស់ Telegram";

      const name = document.getElementById("profileName");
      const username = document.getElementById("profileUsername");
      const role = document.getElementById("profileRole");
      const packageName = document.getElementById("profilePackage");
      const photo = document.getElementById("profilePhoto");
      const extraWrap = document.getElementById("profileExtraWrap");
      const extraVal = document.getElementById("profileExtra");

      if (name) name.textContent = fullName;
      if (username) username.textContent = `Telegram ID: ${user.telegram_id || "N/A"}`;
      if (role) role.textContent = String(user.role || "client").toUpperCase();
      if (packageName) packageName.textContent = String(user.package || "FREE").toUpperCase();

      const extraInfo = user.quota || user.expires_at || user.expiry || "";
      if (extraWrap && extraVal && extraInfo) {
        extraVal.textContent = String(extraInfo);
        extraWrap.hidden = false;
      } else if (extraWrap) {
        extraWrap.hidden = true;
      }

      if (photo) {
        const photoURL = user.photo_url || "";
        photo.src = photoURL.startsWith("https://")
          ? photoURL
          : "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2338bdf8'><circle cx='12' cy='8' r='4'/><path d='M4 20c0-4 4-6 8-6s8 2 8 6'/></svg>";
        photo.alt = "រូបភាពគណនី";
      }

      if (message) message.textContent = "គណនីរបស់អ្នកបានភ្ជាប់ដោយជោគជ័យ។";
      return true;
    }

    isAuthenticated = false;
    if (loggedOut) loggedOut.hidden = false;
    if (loggedIn) loggedIn.hidden = true;
    if (message) message.textContent = "សូមចូលប្រើប្រាស់គណនីដើម្បីទទួលបានសេវាកម្ម។";
    return false;

  } catch {
    isAuthenticated = false;
    if (loggedOut) loggedOut.hidden = false;
    if (loggedIn) loggedIn.hidden = true;
    if (message) message.textContent = "មិនអាចពិនិត្យស្ថានភាពគណនីបានទេ សូមផ្ទុកទំព័រឡើងវិញ។";
    return false;
  }
}

// ចាកចេញ (LOGOUT)
async function logout() {
  const button = document.getElementById("logoutBtn");
  const span = button?.querySelector("span");

  if (button) button.disabled = true;
  if (span) span.textContent = "កំពុងចាកចេញ...";

  try {
    const response = await fetch("/auth/logout", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    });

    if (!response.ok) throw new Error("Logout failed");
    window.location.href = "/";
  } catch {
    showToast("ការចាកចេញមានបញ្ហា សូមព្យាយាមម្តងទៀត។");
    if (button) button.disabled = false;
    if (span) span.textContent = "ចាកចេញពីគណនី (Logout)";
  }
}

// ពិនិត្យស្ថានភាព SERVER
async function loadStatus() {
  const statusSpan = document.querySelector("#vpnStatus span");

  try {
    const response = await fetch(`${API}/status`, { cache: "no-store" });
    if (!response.ok) throw new Error("API error");

    const data = await response.json();
    if (statusSpan) {
      statusSpan.textContent = `ម៉ាស៊ីនមេ៖ ${data.vpnServer}  •  ប្រព័ន្ធ៖ ${data.mode}`;
    }
  } catch {
    if (statusSpan) statusSpan.textContent = "មិនអាចភ្ជាប់ទៅកាន់ VPN API បានទេ";
  }
}

// បង្ហាញបញ្ជី SERVER តាមការស្វែងរក និងត្រងប្រទេស
function renderFilteredServers() {
  const container = document.getElementById("vless-servers") || document.getElementById("servers");
  if (!container) return;

  if (!isAuthenticated) {
    renderLockedState(container);
    return;
  }

  const q = searchQuery.trim().toLowerCase();
  const filtered = vlessServers.filter(item => {
    const code = normalizeCountryCode(item.country);
    const matchesCountry = selectedCountry === "ALL" || code === selectedCountry;
    const matchesQuery =
      !q ||
      String(item.name || "").toLowerCase().includes(q) ||
      String(item.country || "").toLowerCase().includes(q) ||
      code.toLowerCase().includes(q);
    return matchesCountry && matchesQuery;
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-box">
        <p>រកមិនឃើញ Server ដែលត្រូវនឹងការស្វែងរក ឬប្រទេសដែលបានជ្រើសទេ។</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(item => {
    const actualIndex = vlessServers.indexOf(item);
    return `
      <div class="vless-card">
        <div>
          <div class="card-top-row">
            <div class="country-pill">
              ${getCountryFlagSVG(item.country)}
              <span>${escapeHTML(item.country)}</span>
            </div>
            <span class="ready-badge">● រួចរាល់</span>
          </div>

          <h4 class="server-name">${escapeHTML(item.name)}</h4>

          <div class="tags-row">
            <span class="tech-tag">${ICONS.bolt} VLESS</span>
            <span class="tech-tag">${ICONS.shield} TLS / WS</span>
          </div>
        </div>

        <div class="action-buttons">
          <button type="button" class="btn-action btn-copy" data-copy="${actualIndex}" title="ចម្លងកូដ">
            ${ICONS.copy}
            <span>ចម្លង</span>
          </button>

          <button type="button" class="btn-action btn-qr" data-qr="${actualIndex}" title="បង្ហាញ QR Code">
            ${ICONS.qr}
          </button>

          <button type="button" class="btn-action btn-import" data-import="${actualIndex}" title="នាំចូលកម្មវិធី VPN">
            ${ICONS.import}
            <span>ភ្ជាប់ផ្ទាល់</span>
          </button>
        </div>
      </div>
    `;
  }).join("");
}

// ទាញយកបញ្ជី VLESS SERVERS
async function loadVlessServers() {
  const container = document.getElementById("vless-servers") || document.getElementById("servers");
  if (!container) return;

  vlessServers = [];
  container.innerHTML = `<div class="empty-box"><p>កំពុងទាញយកបញ្ជី Server...</p></div>`;

  try {
    const response = await fetch(`${API}/vless-servers`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    });

    if (response.status === 401) {
      isAuthenticated = false;
      renderLockedState(container);
      return;
    }

    if (!response.ok) throw new Error("Unable to load servers");

    const data = await response.json();
    if (!data.authenticated || !Array.isArray(data.servers)) {
      throw new Error("Invalid server response");
    }

    isAuthenticated = true;
    vlessServers = data.servers;

    if (vlessServers.length === 0) {
      container.innerHTML = `<div class="empty-box"><p>មិនទាន់មាន Server នៅឡើយទេ។</p></div>`;
      return;
    }

    renderFilteredServers();

  } catch {
    vlessServers = [];
    container.innerHTML = `
      <div class="empty-box">
        <p>មិនអាចទាញយកបញ្ជី Server បានទេ សូមផ្ទុកទំព័រឡើងវិញ។</p>
      </div>
    `;
  }
}

// ចម្លងកូដ (COPY)
async function copyVlessConfig(index, buttonEl) {
  const item = vlessServers[index];
  if (!item || !item.config) {
    showToast("មិនមាន Config សម្រាប់ចម្លងទេ។");
    return;
  }

  let success = false;
  try {
    await navigator.clipboard.writeText(item.config);
    success = true;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = item.config;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    success = document.execCommand("copy");
    textarea.remove();
  }

  if (success) {
    showToast(`បានចម្លង Config៖ ${item.name || "VLESS"}`);
    if (buttonEl) {
      const oldHTML = buttonEl.innerHTML;
      buttonEl.classList.add("copied");
      buttonEl.innerHTML = `${ICONS.check}<span>បានចម្លង!</span>`;
      setTimeout(() => {
        buttonEl.classList.remove("copied");
        buttonEl.innerHTML = oldHTML;
      }, 1800);
    }
  } else {
    showToast("ការចម្លងបរាជ័យ សូមព្យាយាមម្តងទៀត។");
  }
}

// បង្ហាញ QR CODE
function showQrModal(index) {
  const item = vlessServers[index];
  const modal = document.getElementById("qrModal");
  const qrImg = document.getElementById("qrImage");
  const qrTitle = document.getElementById("qrServerTitle");

  if (!item || !item.config || !modal || !qrImg) return;

  if (qrTitle) qrTitle.textContent = `${item.name} (${item.country})`;
  qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(item.config)}`;
  modal.hidden = false;
}

// ភ្ជាប់ផ្ទាល់ (IMPORT)
function importVlessConfig(index) {
  const item = vlessServers[index];
  if (!item || !item.config) return;
  showToast("កំពុងបើកកម្មវិធី VPN...");
  window.location.href = item.config;
}

// ចាប់ផ្តើមដំណើរការ
document.addEventListener("DOMContentLoaded", async () => {
  // បិទការចុច Right-Click និងការ Copy អត្ថបទលើទំព័រ
  document.addEventListener("contextmenu", e => e.preventDefault());
  document.addEventListener("copy", e => {
    if (!e.target.closest("input, textarea")) {
      e.preventDefault();
    }
  });
  document.addEventListener("cut", e => {
    if (!e.target.closest("input, textarea")) {
      e.preventDefault();
    }
  });

  document.getElementById("logoutBtn")?.addEventListener("click", logout);

  // ប៊ូតុង Refresh
  const refreshBtn = document.getElementById("refreshServersBtn");
  refreshBtn?.addEventListener("click", async () => {
    refreshBtn.classList.add("spinning");
    refreshBtn.disabled = true;
    await Promise.all([loadStatus(), loadProfile()]);
    if (isAuthenticated) {
      await loadVlessServers();
    }
    refreshBtn.classList.remove("spinning");
    refreshBtn.disabled = false;
    showToast("បានផ្ទុកស្ថានភាព និង Server ឡើងវិញ។");
  });

  // ស្វែងរកតាមអក្សរ
  document.getElementById("serverSearchInput")?.addEventListener("input", e => {
    searchQuery = e.target.value || "";
    renderFilteredServers();
  });

  // ត្រងតាមប្រទេស
  document.getElementById("countryFilterChips")?.addEventListener("click", e => {
    const chip = e.target.closest("[data-country]");
    if (!chip) return;

    selectedCountry = chip.dataset.country || "ALL";
    document.querySelectorAll("#countryFilterChips .filter-chip").forEach(btn => {
      btn.classList.toggle("active", btn === chip);
    });
    renderFilteredServers();
  });

  // QR Modal
  const qrModal = document.getElementById("qrModal");
  document.getElementById("closeQrBtn")?.addEventListener("click", () => {
    if (qrModal) qrModal.hidden = true;
  });
  qrModal?.addEventListener("click", e => {
    if (e.target === qrModal) qrModal.hidden = true;
  });

  // Server Card Actions
  const serverList = document.getElementById("vless-servers") || document.getElementById("servers");
  serverList?.addEventListener("click", event => {
    const copyBtn = event.target.closest("[data-copy]");
    const qrBtn = event.target.closest("[data-qr]");
    const importBtn = event.target.closest("[data-import]");

    if (copyBtn) copyVlessConfig(Number(copyBtn.dataset.copy), copyBtn);
    if (qrBtn) showQrModal(Number(qrBtn.dataset.qr));
    if (importBtn) importVlessConfig(Number(importBtn.dataset.import));
  });

  loadStatus();
  const authenticated = await loadProfile();

  if (authenticated) {
    await loadVlessServers();
  } else {
    renderLockedState(serverList);
  }
});
