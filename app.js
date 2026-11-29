
const API = "/api";

// Demo packages
const demoPackages = [
  {
    id: "free",
    name: "FREE",
    price: 0,
    days: 1,
    features: [
      "VLESS Demo",
      "VMESS Demo",
      "Basic Access"
    ]
  },
  {
    id: "vip",
    name: "VIP",
    price: 5,
    days: 30,
    features: [
      "VLESS / VMESS",
      "Premium Access",
      "30 Days Validity"
    ]
  }
];

// Safe HTML output
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// Load server status
async function loadStatus() {
  const server = document.getElementById("server");
  const mode = document.getElementById("mode");

  try {
    const response = await fetch(`${API}/status`);

    if (!response.ok) throw new Error("API error");

    const data = await response.json();

    server.textContent = data.vpnServer;
    mode.textContent = `MODE: ${data.mode}`;
  } catch {
    server.textContent = "API OFFLINE";
    mode.textContent = "Unable to connect";
  }
}

// Display packages
async function loadPackages() {
  const container = document.getElementById("packages");

  try {
    const response = await fetch(`${API}/packages`);

    if (!response.ok) throw new Error("API error");

    const packages = await response.json();

    container.innerHTML = packages.map(item => `
      <div class="package">
        <h3>${escapeHTML(item.name)}</h3>
        <h2>$${Number(item.price)}</h2>
        <p>${Number(item.days)} Days</p>
        ${item.features.map(feature =>
          `<p>✓ ${escapeHTML(feature)}</p>`
        ).join("")}
      </div>
    `).join("");
  } catch {
    container.textContent = "Unable to load packages.";
  }
}

// Generate Demo Configuration
async function generateConfig() {
  const result = document.getElementById("result");
  const button = document.getElementById("generate");

  button.disabled = true;
  button.textContent = "GENERATING...";

  try {
    const protocol =
      document.getElementById("protocol").value;

    const security =
      document.getElementById("security").value;

    const response = await fetch(`${API}/config`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        protocol,
        security
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Generation failed");
    }

    result.textContent =
      JSON.stringify(data, null, 2);

    result.dataset.config =
      JSON.stringify(data);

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

// Copy Demo Configuration
function copyConfig() {
  const result = document.getElementById("result");

  if (!result.dataset.config) {
    alert("Please generate a configuration first.");
    return;
  }

  navigator.clipboard.writeText(result.dataset.config)
    .then(() => alert("Copied successfully!"))
    .catch(() => alert("Copy failed. Please select the text."));
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("generate")
    ?.addEventListener("click", generateConfig);

  loadStatus();
  loadPackages();
});
