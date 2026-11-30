
const packages = [
  {
    id: "free",
    name: "FREE",
    price: 0,
    days: 1,
    features: ["VLESS Demo", "VMESS Demo", "Basic Access"]
  },
  {
    id: "vip",
    name: "VIP",
    price: 5,
    days: 30,
    features: ["VLESS / VMESS", "Premium Access", "30 Days Validity"]
  }
];

const ISSUER = "https://oauth.telegram.org";
const CALLBACK_PATH = "/auth/callback";
const SESSION_COOKIE = "__Host-ci_session";
const encoder = new TextEncoder();

// DEMO SERVER LIST — មិនមែន VPN Server ពិតទេ
const vlessServers = [
  {
    name: "KR Oracle Public Cloud",
    country: "KR",
    status: "DEMO",
    config: "vless://aaaaaabb-4ddd-4eee-9fff-ffffffffffff@172.64.151.167:443?encryption=none&security=tls&type=ws&host=colorhex.qzz.io&path=%2F140.238.5.75%3A13644&sni=colorhex.qzz.io#KR-Oracle"
  },
  {
    name: "KR Oracle Corporation",
    country: "KR",
    status: "DEMO",
    config: "vless://aaaaaabb-4ddd-4eee-9fff-ffffffffffff@172.64.151.167:443?encryption=none&security=tls&type=ws&host=colorhex.qzz.io&path=%2F140.245.65.122%3A443&sni=colorhex.qzz.io#KR-Oracle"
  },
  {
    name: "KR Cloudflare London",
    country: "KR",
    status: "DEMO",
    config: "vless://aaaaaabb-4ddd-4eee-9fff-ffffffffffff@172.64.151.167:443?encryption=none&security=tls&type=ws&host=colorhex.qzz.io&path=%2F146.56.42.21%3A7777&sni=colorhex.qzz.io#KR-Cloudflare"
  },
  {
    name: "JP Oracle Public Cloud",
    country: "JP",
    status: "DEMO",
    config: "vless://aaaaaabb-4ddd-4eee-9fff-ffffffffffff@172.64.151.167:443?encryption=none&security=tls&type=ws&host=colorhex.qzz.io&path=%2F140.238.58.181%3A2053&sni=colorhex.qzz.io#JP-Oracle"
  },
  {
    name: "JP The Constant Company",
    country: "JP",
    status: "DEMO",
    config: "vless://aaaaaabb-4ddd-4eee-9fff-ffffffffffff@172.64.151.167:443?encryption=none&security=tls&type=ws&host=colorhex.qzz.io&path=%2F64.176.36.17%3A443&sni=colorhex.qzz.io#JP-Constant"
  },
  {
    name: "JP Vultr Holdings",
    country: "JP",
    status: "DEMO",
    config: "vless://aaaaaabb-4ddd-4eee-9fff-ffffffffffff@172.64.151.167:443?encryption=none&security=tls&type=ws&host=colorhex.qzz.io&path=%2F45.76.198.248%3A443&sni=colorhex.qzz.io#JP-Vultr"
  },
  {
    name: "JP Akamai Linode",
    country: "JP",
    status: "DEMO",
    config: "vless://aaaaaabb-4ddd-4eee-9fff-ffffffffffff@172.64.151.167:443?encryption=none&security=tls&type=ws&host=colorhex.qzz.io&path=%2F139.162.102.152%3A7002&sni=colorhex.qzz.io#JP-Linode"
  },
  {
    name: "JP CDNetworks",
    country: "JP",
    status: "DEMO",
    config: "vless://aaaaaabb-4ddd-4eee-9fff-ffffffffffff@172.64.151.167:443?encryption=none&security=tls&type=ws&host=colorhex.qzz.io&path=%2F210.138.37.53%3A443&sni=colorhex.qzz.io#JP-CDNetworks"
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

function redirect(url, headers = {}) {
  return new Response(null, {
    status: 302,
    headers: { Location: url, ...headers }
  });
}

function base64url(data) {
  let binary = "";
  for (const byte of data) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeBase64url(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(
    Math.ceil(base64.length / 4) * 4,
    "="
  );
  const binary = atob(padded);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function randomToken(bytes = 32) {
  return base64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

async function sha256(value) {
  return crypto.subtle.digest("SHA-256", encoder.encode(value));
}

async function sha256Hex(value) {
  const hash = new Uint8Array(await sha256(value));
  return Array.from(hash)
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";

  for (const part of cookies.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;

    if (part.slice(0, index).trim() === name) {
      return part.slice(index + 1).trim();
    }
  }

  return null;
}

function cookieHeader(name, value, maxAge) {
  return `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function clearCookie(name) {
  return `${name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

async function verifyTelegramToken(idToken, clientId, expectedNonce) {
  const parts = idToken.split(".");
  if (parts.length !== 3) throw new Error("Invalid ID token");

  const header = JSON.parse(
    new TextDecoder().decode(decodeBase64url(parts[0]))
  );

  const claims = JSON.parse(
    new TextDecoder().decode(decodeBase64url(parts[1]))
  );

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported token algorithm");
  }

  const jwksResponse = await fetch(`${ISSUER}/.well-known/jwks.json`);

  if (!jwksResponse.ok) {
    throw new Error("Unable to get Telegram public keys");
  }

  const jwks = await jwksResponse.json();

  const jwk = jwks.keys.find(key =>
    key.kid === header.kid &&
    key.alg === "RS256" &&
    key.kty === "RSA" &&
    (!key.use || key.use === "sig")
  );

  if (!jwk) throw new Error("Telegram signing key not found");

  const publicKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const validSignature = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    publicKey,
    decodeBase64url(parts[2]),
    encoder.encode(`${parts[0]}.${parts[1]}`)
  );

  if (!validSignature) {
    throw new Error("Invalid Telegram signature");
  }

  const now = Math.floor(Date.now() / 1000);

  const validAudience = Array.isArray(claims.aud)
    ? claims.aud.includes(clientId)
    : claims.aud === clientId;

  if (
    claims.iss !== ISSUER ||
    !validAudience ||
    typeof claims.exp !== "number" ||
    !Number.isFinite(claims.exp) ||
    claims.exp <= now ||
    typeof claims.iat !== "number" ||
    !Number.isFinite(claims.iat) ||
    claims.iat > now + 60 ||
    claims.nonce !== expectedNonce ||
    typeof claims.sub !== "string" ||
    !claims.sub
  ) {
    throw new Error("Invalid Telegram token claims");
  }

  if (
    Array.isArray(claims.aud) &&
    claims.azp &&
    claims.azp !== clientId
  ) {
    throw new Error("Invalid authorized party");
  }

  return claims;
}

async function startTelegramLogin(request, env) {
  if (!env.TELEGRAM_CLIENT_ID || !env.TELEGRAM_CLIENT_SECRET) {
    return json({
      error: "Telegram credentials are not configured"
    }, 500);
  }

  try {
    const url = new URL(request.url);
    const state = randomToken();
    const verifier = randomToken();
    const nonce = randomToken();

    const stateHash = await sha256Hex(state);
    const expiresAt = new Date(
      Date.now() + 10 * 60 * 1000
    ).toISOString();

    await env.DB.prepare(`
      DELETE FROM telegram_oauth_states
      WHERE expires_at <= ?
    `).bind(new Date().toISOString()).run();

    await env.DB.prepare(`
      INSERT INTO telegram_oauth_states
        (state_hash, verifier, nonce, expires_at)
      VALUES (?, ?, ?, ?)
    `).bind(stateHash, verifier, nonce, expiresAt).run();

    const challenge = base64url(
      new Uint8Array(await sha256(verifier))
    );

    const callbackUrl = `${url.origin}${CALLBACK_PATH}`;
    const authUrl = new URL(`${ISSUER}/auth`);

    authUrl.searchParams.set("client_id", env.TELEGRAM_CLIENT_ID);
    authUrl.searchParams.set("redirect_uri", callbackUrl);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "openid profile");
    authUrl.searchParams.set("state", state);
    authUrl.searchParams.set("nonce", nonce);
    authUrl.searchParams.set("code_challenge", challenge);
    authUrl.searchParams.set("code_challenge_method", "S256");

    return redirect(authUrl.toString());
  } catch (error) {
    console.error("Telegram login start error:", error.message);
    return json({
      error: "Unable to start Telegram login"
    }, 500);
  }
}

async function telegramCallback(request, env) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");

  if (!code || !returnedState) {
    return new Response("Invalid login request", { status: 400 });
  }

  try {
    if (!env.TELEGRAM_CLIENT_ID || !env.TELEGRAM_CLIENT_SECRET) {
      throw new Error("Telegram credentials are not configured");
    }

    const stateHash = await sha256Hex(returnedState);
    const now = new Date().toISOString();

    const transaction = await env.DB.prepare(`
      SELECT verifier, nonce
      FROM telegram_oauth_states
      WHERE state_hash = ? AND expires_at > ?
    `).bind(stateHash, now).first();

    if (!transaction) {
      throw new Error("OAuth state not found or expired");
    }

    await env.DB.prepare(`
      DELETE FROM telegram_oauth_states
      WHERE state_hash = ?
    `).bind(stateHash).run();

    const callbackUrl = `${url.origin}${CALLBACK_PATH}`;

    const credentials = btoa(
      `${env.TELEGRAM_CLIENT_ID}:${env.TELEGRAM_CLIENT_SECRET}`
    );

    const tokenResponse = await fetch(`${ISSUER}/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${credentials}`
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: callbackUrl,
        client_id: env.TELEGRAM_CLIENT_ID,
        code_verifier: transaction.verifier
      })
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("Telegram token exchange failed:", errorText);
      throw new Error("Telegram token exchange failed");
    }

    const tokens = await tokenResponse.json();

    if (!tokens.id_token) {
      throw new Error("Telegram ID token missing");
    }

    const profile = await verifyTelegramToken(
      tokens.id_token,
      env.TELEGRAM_CLIENT_ID,
      transaction.nonce
    );

    const telegramId = profile.sub;
    const username = `tg_${telegramId}`;
    const passwordHash = await sha256Hex(randomToken());
    const firstName = profile.given_name || profile.name || "";
    const lastName = profile.family_name || "";
    const photoUrl = profile.picture || "";

    await env.DB.prepare(`
      INSERT INTO users (
        username, password_hash, telegram_id,
        first_name, last_name, photo_url
      )
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(telegram_id)
      DO UPDATE SET
        first_name = excluded.first_name,
        last_name = excluded.last_name,
        photo_url = excluded.photo_url
    `).bind(
      username,
      passwordHash,
      telegramId,
      firstName,
      lastName,
      photoUrl
    ).run();

    const user = await env.DB.prepare(`
      SELECT id FROM users WHERE telegram_id = ?
    `).bind(telegramId).first();

    if (!user) throw new Error("Unable to create user");

    const sessionToken = randomToken();
    const sessionId = await sha256Hex(sessionToken);

    const expiresAt = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    await env.DB.prepare(`
      INSERT INTO sessions (id, user_id, expires_at)
      VALUES (?, ?, ?)
    `).bind(sessionId, user.id, expiresAt).run();

    const headers = new Headers();

    headers.append(
      "Set-Cookie",
      cookieHeader(SESSION_COOKIE, sessionToken, 2592000)
    );

    headers.set("Location", "/");
    headers.set("Cache-Control", "no-store");

    return new Response(null, {
      status: 302,
      headers
    });

  } catch (error) {
    console.error("Telegram login error:", error.message);

    return new Response(
      "Telegram login failed. Please try again.",
      {
        status: 401,
        headers: {
          "Content-Type": "text/plain; charset=UTF-8",
          "Cache-Control": "no-store"
        }
      }
    );
  }
}

async function getCurrentUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);

  if (!token) {
    return json({
      authenticated: false,
      user: null
    });
  }

  const sessionId = await sha256Hex(token);
  const now = new Date().toISOString();

  const user = await env.DB.prepare(`
    SELECT
      users.id,
      users.username,
      users.telegram_id,
      users.first_name,
      users.last_name,
      users.photo_url,
      users.role,
      users.package,
      users.expires_at
    FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.id = ? AND sessions.expires_at > ?
  `).bind(sessionId, now).first();

  if (!user) {
    return json({
      authenticated: false,
      user: null
    });
  }

  return json({
    authenticated: true,
    user
  });
}

async function logout(request, env) {
  const token = getCookie(request, SESSION_COOKIE);

  if (token) {
    const sessionId = await sha256Hex(token);

    await env.DB.prepare(
      "DELETE FROM sessions WHERE id = ?"
    ).bind(sessionId).run();
  }

  return redirect("/", {
    "Set-Cookie": clearCookie(SESSION_COOKIE)
  });
}

// ពិនិត្យ Login សម្រាប់ API ដែលត្រូវការការពារ
async function requireLogin(request, env) {
  const response = await getCurrentUser(request, env);
  const data = await response.json();

  if (!data.authenticated) {
    return {
      authenticated: false,
      response: json({
        error: "Please login first",
        authenticated: false
      }, 401)
    };
  }

  return {
    authenticated: true,
    user: data.user
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/auth/telegram" && request.method === "GET") {
      return startTelegramLogin(request, env);
    }

    if (path === CALLBACK_PATH && request.method === "GET") {
      return telegramCallback(request, env);
    }

    if (path === "/auth/logout" && request.method === "GET") {
      return logout(request, env);
    }

    if (path === "/api/me" && request.method === "GET") {
      return getCurrentUser(request, env);
    }

    if (path === "/api/status" && request.method === "GET") {
      return json({
        name: "CAMBO INTERNET",
        mode: "DEMO",
        vpnServer: "NOT_CONNECTED",
        database: env.DB ? "CONFIGURED" : "NOT_CONFIGURED"
      });
    }

    if (path === "/api/packages" && request.method === "GET") {
      return json(packages);
    }

    // VLESS SERVERS — LOGIN REQUIRED
    if (path === "/api/vless-servers" && request.method === "GET") {
      const auth = await requireLogin(request, env);

      if (!auth.authenticated) {
        return auth.response;
      }

      return json({
        authenticated: true,
        mode: "DEMO",
        servers: vlessServers
      });
    }

    // VPN CONFIG GENERATOR — LOGIN REQUIRED
    if (path === "/api/config" && request.method === "POST") {
      const auth = await requireLogin(request, env);

      if (!auth.authenticated) {
        return auth.response;
      }

      let body;

      try {
        body = await request.json();
      } catch {
        return json({
          error: "Invalid JSON request"
        }, 400);
      }

      const protocol = String(body.protocol || "").toUpperCase();
      const security = String(body.security || "").toUpperCase();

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
        message: "Connect an Xray VPS to create a real VPN configuration."
      });
    }

    if (path.startsWith("/api/")) {
      return json({
        error: "API route not found"
      }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
