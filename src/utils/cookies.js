export function setCookie(name, value, days = 30) {
  try {
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    const encoded = encodeURIComponent(JSON.stringify(value));
    document.cookie = `${name}=${encoded}; expires=${expires}; path=/; SameSite=Lax`;
  } catch {
    // ignore cookie size/write errors
  }
}

export function getCookie(name, fallback = null) {
  try {
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${name}=`));
    if (!match) return fallback;
    const raw = match.split('=').slice(1).join('=');
    return JSON.parse(decodeURIComponent(raw));
  } catch {
    return fallback;
  }
}

export function deleteCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

