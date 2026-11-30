
const API = "/api";

// VLESS SERVER DATA — LOAD FROM PROTECTED API
let vlessServers = [];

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
          <h3>🔒 LOGIN REQUIRED</h3>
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
        <h3>🌐 ${escapeHTML(item.country)} SERVER</h3>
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
        <h3>🔒 LOGIN REQUIRED</h3>
        <p>Please login with Telegram to access VLESS servers.</p>
      </div>
    `;
  }
});
