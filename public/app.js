const API = "/api";

// VLESS SERVER DATA — LOAD FROM PROTECTED API
let vlessServers = [];

// COUNTRY FLAGS (SVG)
const COUNTRY_FLAGS = {
  KH: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Cambodia"><rect width="30" height="20" fill="#032ea1"/><rect y="5" width="30" height="10" fill="#e00025"/><path fill="#ffffff" d="M7 13h16v1.5H7zm2-3h2v3H9zm3-2h2v5h-2zm3-2.5h2V13h-2zm3 2.5h2v5h-2zm3 2h2v3h-2z"/></svg>`,
  SG: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Singapore"><rect width="30" height="10" fill="#ef3340"/><rect y="10" width="30" height="10" fill="#ffffff"/><circle cx="8.5" cy="5" r="3.4" fill="#ffffff"/><circle cx="10" cy="5" r="3.1" fill="#ef3340"/><circle cx="10.5" cy="3.6" r="0.8" fill="#ffffff"/><circle cx="12" cy="4.7" r="0.8" fill="#ffffff"/><circle cx="11.5" cy="6.4" r="0.8" fill="#ffffff"/><circle cx="9.6" cy="6.4" r="0.8" fill="#ffffff"/><circle cx="9.1" cy="4.7" r="0.8" fill="#ffffff"/></svg>`,
  JP: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Japan"><rect width="30" height="20" fill="#ffffff"/><circle cx="15" cy="10" r="5.5" fill="#bc002d"/></svg>`,
  US: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="United States"><rect width="30" height="20" fill="#ffffff"/><rect y="0" width="30" height="1.54" fill="#b22234"/><rect y="3.08" width="30" height="1.54" fill="#b22234"/><rect y="6.15" width="30" height="1.54" fill="#b22234"/><rect y="9.23" width="30" height="1.54" fill="#b22234"/><rect y="12.31" width="30" height="1.54" fill="#b22234"/><rect y="15.38" width="30" height="1.54" fill="#b22234"/><rect y="18.46" width="30" height="1.54" fill="#b22234"/><rect width="12" height="10.77" fill="#3c3b6e"/></svg>`,
  TH: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Thailand"><rect width="30" height="20" fill="#a51931"/><rect y="3.33" width="30" height="13.34" fill="#ffffff"/><rect y="6.67" width="30" height="6.66" fill="#2d2a4a"/></svg>`,
  VN: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Vietnam"><rect width="30" height="20" fill="#da251d"/><polygon fill="#ffff00" points="15,4.5 16.7,9.5 22,9.5 17.7,12.6 19.3,17.6 15,14.5 10.7,17.6 12.3,12.6 8,9.5 13.3,9.5"/></svg>`,
  MY: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="Malaysia"><rect width="30" height="20" fill="#ffffff"/><rect y="0" width="30" height="1.43" fill="#cc0001"/><rect y="2.86" width="30" height="1.43" fill="#cc0001"/><rect y="5.71" width="30" height="1.43" fill="#cc0001"/><rect y="8.57" width="30" height="1.43" fill="#cc0001"/><rect y="11.43" width="30" height="1.43" fill="#cc0001"/><rect y="14.29" width="30" height="1.43" fill="#cc0001"/><rect y="17.14" width="30" height="1.43" fill="#cc0001"/><rect width="15" height="11.43" fill="#010066"/><circle cx="7.5" cy="5.7" r="3.2" fill="#ffcc00"/><circle cx="8.6" cy="5.7" r="2.7" fill="#010066"/></svg>`,
  KR: `<svg class="flag-icon" viewBox="0 0 30 20" aria-label="South Korea"><rect width="30" height="20" fill="#ffffff"/><circle cx="15" cy="10" r="4.5" fill="#cd2e3a"/><path d="M10.5 10a2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 1 4.5 0 4.5 4.5 0 0 1-9 0z" fill="#0047a0"/></svg>`,
  GLOBE: `<svg class="flag-icon" viewBox="0 0 24 24" fill="none" stroke="#39dcff" stroke-width="2" aria-label="Server"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/></svg>`
};

const LOCK_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffc45b" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:6px"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

function getCountryFlagSVG(countryValue) {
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

  if (aliasMap[raw]) return COUNTRY_FLAGS[aliasMap[raw]];

  const matchedKey = Object.keys(aliasMap).find(key => raw.includes(key));
  return matchedKey ? COUNTRY_FLAGS[aliasMap[matchedKey]] : COUNTRY_FLAGS.GLOBE;
}

// SAFE HTML
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// TELEGRAM LOGIN / PROFILE
async function loadProfile() {
  const loggedOut = document.getElementById("loggedOut");
  const loggedIn = document.getElementById("loggedIn");
  const message = document.getElementById("authMessage");

  try {
    const response = await fetch(`${API}/me`, {
      credentials: "same-origin",
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Unable to check account");
    }

    const data = await response.json();

    if (data.authenticated && data.user) {
      const user = data.user;

      if (loggedOut) loggedOut.hidden = true;
      if (loggedIn) loggedIn.hidden = false;

      const fullName = [
        user.first_name,
        user.last_name
      ].filter(Boolean).join(" ") || "Telegram User";

      const name = document.getElementById("profileName");
      const username = document.getElementById("profileUsername");
      const role = document.getElementById("profileRole");
      const packageName = document.getElementById("profilePackage");
      const photo = document.getElementById("profilePhoto");

      if (name) name.textContent = fullName;

      if (username) {
        username.textContent =
          `Telegram ID: ${user.telegram_id || "N/A"}`;
      }

      if (role) {
        role.textContent =
          String(user.role || "client").toUpperCase();
      }

      if (packageName) {
        packageName.textContent =
          String(user.package || "FREE").toUpperCase();
      }

      if (photo) {
        const photoURL = user.photo_url || "";

        photo.src = photoURL.startsWith("https://")
          ? photoURL
          : "";

        photo.alt = "Telegram Profile";
      }

      if (message) {
        message.textContent = "Account connected successfully.";
      }

      return true;
    }

    if (loggedOut) loggedOut.hidden = false;
    if (loggedIn) loggedIn.hidden = true;

    if (message) {
      message.textContent = "Please login to access your account.";
    }

    return false;

  } catch (error) {
    if (loggedOut) loggedOut.hidden = false;
    if (loggedIn) loggedIn.hidden = true;

    if (message) {
      message.textContent =
        "Unable to check login status. Please refresh.";
    }

    return false;
  }
}

// LOGOUT
async function logout() {
  const button = document.getElementById("logoutBtn");

  if (button) {
    button.disabled = true;
    button.textContent = "LOGGING OUT...";
  }

  try {
    const response = await fetch("/auth/logout", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Logout failed");
    }

    window.location.href = "/";

  } catch {
    alert("Logout failed. Please try again.");

    if (button) {
      button.disabled = false;
      button.textContent = "Logout";
    }
  }
}

// LOAD SERVER STATUS
async function loadStatus() {
  const server = document.getElementById("server");
  const mode = document.getElementById("mode");
  const status = document.getElementById("vpnStatus");

  try {
    const response = await fetch(`${API}/status`, {
      cache: "no-store"
    });

    if (!response.ok) throw new Error("API error");

    const data = await response.json();

    if (server) server.textContent = data.vpnServer;
    if (mode) mode.textContent = `MODE: ${data.mode}`;

    if (status) {
      status.textContent =
        `SERVER: ${data.vpnServer} | MODE: ${data.mode}`;
    }

  } catch {
    if (server) server.textContent = "API OFFLINE";
    if (mode) mode.textContent = "Unable to connect";
    if (status) status.textContent = "VPN API OFFLINE";
  }
}

// LOAD PACKAGES
async function loadPackages() {
  const container = document.getElementById("packages");
  if (!container) return;

  try {
    const response = await fetch(`${API}/packages`);

    if (!response.ok) throw new Error("API error");

    const packages = await response.json();

    container.innerHTML = packages.map(item => `
      <div class="package">
        <h3>${escapeHTML(item.name)}</h3>
        <h2>$${Number(item.price)}</h2>
        <p>${Number(item.days)} Days</p>
        ${(Array.isArray(item.features) ? item.features : [])
          .map(feature => `<p>✓ ${escapeHTML(feature)}</p>`)
          .join("")}
      </div>
    `).join("");

  } catch {
    container.textContent = "Unable to load packages.";
  }
}

// LOAD VLESS SERVERS — LOGIN REQUIRED
async function loadVlessServers() {
  const container =
    document.getElementById("vless-servers") ||
    document.getElementById("servers");

  if (!container) return;

  vlessServers = [];

  container.innerHTML = `
    <p class="muted">
      Checking account access...
    </p>
  `;

  try {
    const response = await fetch(`${API}/vless-servers`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store"
    });

    if (response.status === 401) {
      container.innerHTML = `
        <div class="package">
          <h3>${LOCK_ICON}LOGIN REQUIRED</h3>
          <p>Please login with Telegram to access VLESS servers.</p>
        </div>
      `;
      return;
    }

    if (!response.ok) {
      throw new Error("Unable to load servers");
    }

    const data = await response.json();

    if (!data.authenticated || !Array.isArray(data.servers)) {
      throw new Error("Invalid server response");
    }

    vlessServers = data.servers;

    if (vlessServers.length === 0) {
      container.textContent = "No servers available.";
      return;
    }

    container.innerHTML = vlessServers.map((item, index) => `
      <div class="package vless-card">
        <h3 style="display:flex;align-items:center;gap:8px;">
          ${getCountryFlagSVG(item.country)}
          <span>${escapeHTML(item.country)} SERVER</span>
        </h3>
        <h4>${escapeHTML(item.name)}</h4>
        <p>Protocol: VLESS</p>
        <p>Security: TLS / WS</p>
        <p class="muted">Status: DEMO ONLY</p>

        <button type="button" data-copy="${index}">
          COPY CONFIG
        </button>

        <button
          type="button"
          class="import-btn"
          data-import="${index}">
          IMPORT VLESS
        </button>
      </div>
    `).join("");

  } catch (error) {
    vlessServers = [];

    container.innerHTML = `
      <p class="muted">
        Unable to load VLESS servers. Please refresh.
      </p>
    `;
  }
}

// COPY CONFIG
async function copyVlessConfig(index) {
  const item = vlessServers[index];

  if (!item || !item.config) {
    alert("Server unavailable. Please login again.");
    return;
  }

  try {
    await navigator.clipboard.writeText(item.config);
    alert("VLESS Config copied!");

  } catch {
    const textarea = document.createElement("textarea");

    textarea.value = item.config;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";

    document.body.appendChild(textarea);
    textarea.select();

    const copied = document.execCommand("copy");
    textarea.remove();

    alert(copied
      ? "VLESS Config copied!"
      : "Copy failed. Please try again.");
  }
}

// IMPORT CONFIG
function importVlessConfig(index) {
  const item = vlessServers[index];

  if (!item || !item.config) {
    alert("Server unavailable. Please login again.");
    return;
  }

  window.location.href = item.config;
}

// GENERATE DEMO CONFIG
async function generateConfig() {
  const result = document.getElementById("result");
  const button = document.getElementById("generate");

  if (!result || !button) return;

  button.disabled = true;
  button.textContent = "GENERATING...";

  try {
    const protocol =
      document.getElementById("protocol")?.value;

    const security =
      document.getElementById("security")?.value;

    const response = await fetch(`${API}/config`, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        protocol,
        security
      })
    });

    const data = await response.json();

    if (response.status === 401) {
      throw new Error("Please login before generating config.");
    }

    if (!response.ok) {
      throw new Error(data.error || "Generation failed");
    }

    result.textContent =
      JSON.stringify(data, null, 2);

    if (data.mode === "DEMO") {
      result.textContent +=
        "\n\nDEMO ONLY - NOT A REAL VPN CONNECTION";
    }

  } catch (error) {
    result.textContent = error.message;

  } finally {
    button.disabled = false;
    button.textContent = "GENERATE CONFIG";
  }
}

// INITIALIZE
document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("generate")
    ?.addEventListener("click", generateConfig);

  document.getElementById("logoutBtn")
    ?.addEventListener("click", logout);

  const serverList =
    document.getElementById("vless-servers") ||
    document.getElementById("servers");

  serverList?.addEventListener("click", event => {
    const copyButton = event.target.closest("[data-copy]");
    const importButton = event.target.closest("[data-import]");

    if (copyButton) {
      copyVlessConfig(Number(copyButton.dataset.copy));
    }

    if (importButton) {
      importVlessConfig(Number(importButton.dataset.import));
    }
  });

  loadStatus();
  loadPackages();

  const authenticated = await loadProfile();

  if (authenticated) {
    await loadVlessServers();
  } else if (serverList) {
    serverList.innerHTML = `
      <div class="package">
        <h3>${LOCK_ICON}LOGIN REQUIRED</h3>
        <p>Please login with Telegram to access VLESS servers.</p>
      </div>
    `;
  }
});
