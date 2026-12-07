# Headless / No-Browser OAuth Guide (Device Code & Refresh Token)

If you run Claude Code, Codex CLI, or a custom MCP client on a remote SSH server, container, or cloud IDE where a local `127.0.0.1` browser OAuth callback cannot reach your machine, use **RFC 8628 Device Authorization** against `https://mcp.unrealcloud.ai`.

You can inspect the live public OAuth metadata at any time:

```bash
curl -s https://mcp.unrealcloud.ai/.well-known/oauth-authorization-server
```

---

## 1. Authorize Once With Device Code

### Step 1: Request a device code

```bash
curl -s -X POST https://mcp.unrealcloud.ai/device/code \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=uc_device_public&scope=unreal:tools"
```

Response fields:
- `device_code` — secret polling token (keep private)
- `user_code` — short code (e.g. `ABCD-EFGH`)
- `verification_uri_complete` — direct approval URL (open on any phone or laptop browser)
- `expires_in` — seconds until the device code expires (default 600s)
- `interval` — minimum polling interval in seconds (default 5s)

### Step 2: Approve in any browser

Open `verification_uri_complete` on your laptop or phone, sign in to Unreal Cloud, and approve the request once.

### Step 3: Poll `/token` until approved

Poll **no faster than `interval` seconds** (if you receive `slow_down`, increase the delay):

```bash
curl -s -X POST https://mcp.unrealcloud.ai/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=urn:ietf:params:oauth:grant-type:device_code&device_code=<DEVICE_CODE>&client_id=uc_device_public"
```

While waiting, the endpoint returns `{"error":"authorization_pending"}`. Once approved, it returns:

```json
{
  "access_token": "...",
  "token_type": "Bearer",
  "expires_in": 2592000,
  "refresh_token": "...",
  "scope": "unreal:tools"
}
```

- **`access_token`** is valid for **30 days** (`2592000` seconds).
- **`refresh_token`** is valid for **90 days**.
- **Always save both `access_token` and `refresh_token`** (with restrictive file permissions, e.g. `chmod 600`, and never commit them to Git).

---

## 2. Renew Automatically With `refresh_token` (No Re-Approval Needed)

When `access_token` approaches expiry—or if `/mcp` returns HTTP `401`—do **not** run `/device/code` again and do **not** ask the user to re-approve in the browser. Instead, exchange your saved `refresh_token`:

```bash
curl -s -X POST https://mcp.unrealcloud.ai/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=refresh_token&refresh_token=<SAVED_REFRESH_TOKEN>&client_id=uc_device_public"
```

Important:
- **Refresh tokens rotate on every use.** Immediately overwrite your saved `access_token` and `refresh_token` with the new pair returned by `/token`.
- Reusing an already-rotated `refresh_token` revokes the token family for security; only fall back to `/device/code` if refresh returns `invalid_grant` (e.g., expired after 90 days or manually revoked).

---

## 3. Calling the MCP Endpoint

Send the bearer token in the `Authorization` header to `https://mcp.unrealcloud.ai/mcp` (Streamable HTTP):

```text
Authorization: Bearer <ACCESS_TOKEN>
```

When you are on a normal local machine with a browser, prefer standard built-in MCP OAuth (`claude mcp add --transport http unreal-cloud https://mcp.unrealcloud.ai/mcp` or `codex mcp login unreal-cloud`), which handles token storage and automatic refresh for you.
