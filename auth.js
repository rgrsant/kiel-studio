(function () {
  const UNRESERVED = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

  function randomString(len) {
    const bytes = new Uint8Array(len);
    window.crypto.getRandomValues(bytes);
    let out = "";
    for (let i = 0; i < len; i++) {
      out += UNRESERVED[bytes[i] % UNRESERVED.length];
    }
    return out;
  }

  async function sha256Hex(input) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function startTikTokLogin(buttonEl) {
    const cfg = window.KIEL_STUDIO_CONFIG || {};
    const paramsObj = new URLSearchParams(window.location.search);
    const clientKey = (paramsObj.get("client_key") || cfg.clientKey || "").trim();
    const redirectUri = (cfg.redirectUri || "http://127.0.0.1:8765/callback").trim();
    const scopes = (cfg.scopes || "user.info.basic,video.upload,video.publish").trim();

    if (!clientKey) {
      alert("TikTok Client Key is not configured yet.");
      return;
    }

    if (buttonEl) {
      buttonEl.disabled = true;
      buttonEl.dataset.prevText = buttonEl.textContent;
      buttonEl.textContent = "Redirecting to TikTok...";
    }

    try {
      const verifier = randomString(64);
      const challenge = await sha256Hex(verifier);
      const state = randomString(24);

      try {
        sessionStorage.setItem("kiel_studio_pkce_state", state);
        sessionStorage.setItem("kiel_studio_pkce_verifier", verifier);
      } catch (_) {}

      const qs = new URLSearchParams({
        client_key: clientKey,
        scope: scopes,
        response_type: "code",
        redirect_uri: redirectUri,
        state: state,
        code_challenge: challenge,
        code_challenge_method: "S256"
      });

      window.location.href = "https://www.tiktok.com/v2/auth/authorize/?" + qs.toString();
    } catch (err) {
      if (buttonEl) {
        buttonEl.disabled = false;
        buttonEl.textContent = buttonEl.dataset.prevText || "Continue with TikTok";
      }
      alert("Could not initialize TikTok Login: " + (err && err.message ? err.message : err));
    }
  }

  window.startTikTokLogin = startTikTokLogin;

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-tiktok-login]").forEach(function (el) {
      el.addEventListener("click", function (ev) {
        ev.preventDefault();
        startTikTokLogin(el);
      });
    });
  });
})();
