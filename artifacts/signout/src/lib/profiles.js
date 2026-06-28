const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function apiGet(path) {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

async function apiPost(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 409) throw new Error("Username already taken");
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function searchProfiles(query) {
  const params = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
  return apiGet(`/api/users/search${params}`);
}

export async function getProfile(username) {
  try {
    return await apiGet(`/api/users/${encodeURIComponent(username.toLowerCase())}`);
  } catch (err) {
    if (err.message?.includes("404") || err.message?.includes("not found")) return null;
    throw err;
  }
}

export async function checkUsernameAvailable(username) {
  try {
    await apiGet(`/api/users/${encodeURIComponent(username.toLowerCase())}`);
    return false;
  } catch {
    return true;
  }
}

export async function createProfile({
  fullName, username, school, country, bio, graduationYear, photoUrl, plan, theme,
}) {
  return apiPost("/api/users", {
    fullName,
    username: username.toLowerCase(),
    ...(school ? { school } : {}),
    ...(country ? { country } : {}),
    ...(bio ? { bio } : {}),
    ...(graduationYear ? { graduationYear: Number(graduationYear) } : {}),
    ...(photoUrl ? { photoUrl } : {}),
    plan: plan || "standard",
    ...(theme ? { theme } : {}),
  });
}

export async function adminGetProfiles(token) {
  const res = await fetch(`${BASE}/api/admin/profiles`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function adminDeleteProfile(token, id) {
  const res = await fetch(`${BASE}/api/admin/profiles/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function adminUpdateProfile(token, id, data) {
  const res = await fetch(`${BASE}/api/admin/profiles/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed: ${res.status}`);
  }
  return res.json();
}
