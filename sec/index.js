
const packages = [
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

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // API: Server Status
    if (path === "/api/status" && request.method === "GET") {
      return json({
        name: "CAMBO INTERNET",
        mode: "DEMO",
        vpnServer: "NOT_CONNECTED",
        database: env.DB
          ? "CONFIGURED"
          : "NOT_CONFIGURED"
      });
    }

    // API: Packages
    if (path === "/api/packages" && request.method === "GET") {
      return json(packages);
    }

    // API: Generate Demo Configuration
    if (path === "/api/config" && request.method === "POST") {
      let body;

      try {
        body = await request.json();
      } catch {
        return json({
          error: "Invalid JSON request"
        }, 400);
      }

      const protocol = String(
        body.protocol || ""
      ).toUpperCase();

      const security = String(
        body.security || ""
      ).toUpperCase();

      if (!["VLESS", "VMESS"].includes(protocol)) {
        return json({
          error: "Invalid protocol"
        }, 400);
      }

      if (!["TLS", "NONE"].includes(security)) {
        return json({
          error: "Invalid security"
        }, 400);
      }

      return json({
        mode: "DEMO",
        protocol,
        security,
        server: "NOT_CONNECTED",
        status: "PREVIEW_ONLY",
        message:
          "Connect an Xray VPS to create a real VPN configuration."
      });
    }

    // Unknown API route
    if (path.startsWith("/api/")) {
      return json({
        error: "API route not found"
      }, 404);
    }

    // Website files
    return env.ASSETS.fetch(request);
  }
};
