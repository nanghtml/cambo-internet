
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
const OAUTH_COOKIE = "__Host-ci_oauth";

const encoder = new TextEncoder();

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
    headers: {
      Location: url,
      ...headers
    }
  });
}

function randomToken(bytes = 32) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return base64url(data);
}

function base64url(data) {
  let binary = "";

  for (const byte of data) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function decodeBase64url(value) {
  const base64 = value
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const padded = base64.padEnd(
    Math.ceil(base64.length / 4) * 4,
    "="
  );

  const binary = atob(padded);

  return Uint8Array.from(
    binary,
    char => char.charCodeAt(0)
  );
}

async function sha256(value) {
  return crypto.subtle.digest(
    "SHA-256",
    encoder.encode(value)
  );
}

async function sha256Hex(value) {
  const hash = new Uint8Array(await sha256(value));

  return Array.from(hash)
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function signOAuthCookie(value, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(value)
  );

  return base64url(new Uint8Array(signature));
}

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";

  for (const part of cookies.split(";")) {
    const index = part.indexOf("=");

    if (index < 0) continue;

    const key = part.slice(0, index).trim();

    if (key === name) {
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

async function createOAuthCookie(state, verifier, nonce, secret) {
  const payload = `${state}.${verifier}.${nonce}`;

  const signature = await signOAuthCookie(
    payload,
    secret
  );

  return `${payload}.${signature}`;
}

async function verifyOAuthCookie(value, secret) {
  if (!value) return null;

  const parts = value.split(".");

  if (parts.length !== 4) return null;

  const [state, verifier, nonce, signature] = parts;

  const payload = `${state}.${verifier}.${nonce}`;

  const expected = await signOAuthCookie(
    payload,
    secret
  );

  if (signature !== expected) return null;

  return { state, verifier, nonce };
}

// Verify Telegram ID Token signature and claims.
async function verifyTelegramToken(idToken, clientId, expectedNonce) {
  const parts = idToken.split(".");

  if (parts.length !== 3) {
    throw new Error("Invalid ID token");
  }

  const header = JSON.parse(
    new TextDecoder().decode(
      decodeBase64url(parts[0])
    )
  );

  const claims = JSON.parse(
    new TextDecoder().decode(
      decodeBase64url(parts[1])
    )
  );

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported token algorithm");
  }

  const jwksResponse = await fetch(
    `${ISSUER}/.well-known/jwks.json`
  );

  if (!jwksResponse.ok) {
    throw new Error("Unable to get Telegram public keys");
  }

  const jwks = await jwksResponse.json();

  const jwk = jwks.keys.find(
    key => key.kid === header.kid && key.alg === "RS256"
  );

  if (!jwk) {
    throw new Error("Telegram signing key not found");
  }

  const publicKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    {
      name: "RSASSA-PKCS1-v1_5",
      hash: "SHA-256"
    },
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
    claims.exp <= now ||
    claims.iat > now + 60 ||
    claims.nonce !== expectedNonce ||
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

  const url = new URL(request.url);

  const state = randomToken();
  const verifier = randomToken();
  const nonce = randomToken();

  const challenge = base64url(
    new Uint8Array(await sha256(verifier))
  );

  const callbackUrl =
    `${url.origin}${CALLBACK_PATH}`;

  const authUrl = new URL(`${ISSUER}/auth`);

  authUrl.searchParams.set(
    "client_id",
    env.TELEGRAM_CLIENT_ID
  );

  authUrl.searchParams.set(
    "redirect_uri",
    callbackUrl
  );

  authUrl.searchParams.set(
    "response_type",
    "code"
  );

  authUrl.searchParams.set(
    "scope",
    "openid profile"
  );

  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("nonce", nonce);

  authUrl.searchParams.set(
    "code_challenge",
    challenge
  );

  authUrl.searchParams.set(
    "code_challenge_method",
    "S256"
  );

  const oauthCookie = await createOAuthCookie(
    state,
    verifier,
    nonce,
    env.TELEGRAM_CLIENT_SECRET
  );

  return redirect(authUrl.toString(), {
    "Set-Cookie": cookieHeader(
      OAUTH_COOKIE,
      oauthCookie,
      600
    )
  });
}

async function telegramCallback(request, env) {
  const url = new URL(request.url);

  const clearOAuth = clearCookie(OAUTH_COOKIE);

  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const oauthCookie = getCookie(request, OAUTH_COOKIE);

  if (!code || !returnedState || !oauthCookie) {
    return new Response("Invalid login request", {
      status: 400,
      headers: { "Set-Cookie": clearOAuth }
    });
  }

  try {
    const transaction = await verifyOAuthCookie(
      oauthCookie,
      env.TELEGRAM_CLIENT_SECRET
    );

    if (
      !transaction ||
      transaction.state !== returnedState
    ) {
      throw new Error("Invalid OAuth state");
    }

    const callbackUrl =
      `${url.origin}${CALLBACK_PATH}`;

    const credentials = btoa(
      `${env.TELEGRAM_CLIENT_ID}:${env.TELEGRAM_CLIENT_SECRET}`
    );

    const tokenResponse = await fetch(
      `${ISSUER}/token`,
      {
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
      }
    );

    if (!tokenResponse.ok) {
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

    const telegramId = String(profile.sub);

    const username = `tg_${telegramId}`;

    const passwordHash = await sha256Hex(
      randomToken()
    );

    const firstName =
      profile.given_name || profile.name || "";

    const lastName =
      profile.family_name || "";

    const photoUrl =
      profile.picture || "";

    await env.DB.prepare(`
      INSERT INTO users (
        username,
        password_hash,
        telegram_id,
        first_name,
        last_name,
        photo_url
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
      SELECT id FROM users
      WHERE telegram_id = ?
    `).bind(telegramId).first();

    if (!user) {
      throw new Error("Unable to create user");
    }

    const sessionToken = randomToken(32);
    const sessionId = await sha256Hex(sessionToken);

    const expiresAt = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    await env.DB.prepare(`
      INSERT INTO sessions (
        id,
        user_id,
        expires_at
      )
      VALUES (?, ?, ?)
    `).bind(
      sessionId,
      user.id,
      expiresAt
    ).run();

    const headers = new Headers();

    headers.append(
      "Set-Cookie",
      cookieHeader(SESSION_COOKIE, sessionToken, 2592000)
    );

    headers.append("Set-Cookie", clearOAuth);

    headers.set("Location", "/");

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
          "Set-Cookie": clearOAuth,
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
    WHERE sessions.id = ?
      AND sessions.expires_at > ?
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

    await env.DB.prepare(`
      DELETE FROM sessions WHERE id = ?
    `).bind(sessionId).run();
  }

  return redirect("/", {
    "Set-Cookie": clearCookie(SESSION_COOKIE)
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Telegram Login
    if (path === "/auth/telegram" && request.method === "GET") {
      return startTelegramLogin(request, env);
    }

    if (path === CALLBACK_PATH && request.method === "GET") {
      return telegramCallback(request, env);
    }

    if (path === "/auth/logout") {
      return logout(request, env);
    }

    // Current User
    if (path === "/api/me" && request.method === "GET") {
      return getCurrentUser(request, env);
    }

    // Server Status
    if (path === "/api/status" && request.method === "GET") {
      return json({
        name: "CAMBO INTERNET",
        mode: "DEMO",
        vpnServer: "NOT_CONNECTED",
        database: env.DB ? "CONFIGURED" : "NOT_CONFIGURED"
      });
    }

    // Packages
    if (path === "/api/packages" && request.method === "GET") {
      return json(packages);
    }

    // Demo Configuration
    if (path === "/api/config" && request.method === "POST") {
      let body;

      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON request" }, 400);
      }

      const protocol = String(
        body.protocol || ""
      ).toUpperCase();

      const security = String(
        body.security || ""
      ).toUpperCase();

      if (!["VLESS", "VMESS"].includes(protocol)) {
        return json({ error: "Invalid protocol" }, 400);
      }

      if (!["TLS", "NONE"].includes(security)) {
        return json({ error: "Invalid security" }, 400);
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
      return json({ error: "API route not found" }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
