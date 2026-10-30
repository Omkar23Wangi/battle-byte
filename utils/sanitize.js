export function sanitizeHtml(input = "") {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

export function sanitizeString(input = "") {
  if (typeof input !== "string") return "";
  return input.trim().replace(/<[^>]*>/g, "").replace(/\s+/g, " ");
}

export function sanitizeEmail(email = "") {
  return String(email).toLowerCase().trim();
}

export function sanitizeSearchQuery(query = "") {
  return String(query)
    .trim()
    .replace(/[%_\\;'"]/g, "")
    .substring(0, 200);
}

export function sanitizeUrl(url = "") {
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

export function sanitizeAiResponse(text = "") {
  return sanitizeString(text).substring(0, 10000);
}
