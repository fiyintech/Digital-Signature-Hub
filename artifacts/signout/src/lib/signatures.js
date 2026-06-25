const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export async function getSignatures(username) {
  const res = await fetch(`${BASE}/api/users/${encodeURIComponent(username.toLowerCase())}/signatures`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function createSignature(username, { signerName, message, signatureDataUrl }) {
  const res = await fetch(
    `${BASE}/api/users/${encodeURIComponent(username.toLowerCase())}/signatures`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signerName, message: message || undefined, signatureDataUrl }),
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}
