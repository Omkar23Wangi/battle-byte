/**
 * Strip HTML tags from a string to prevent XSS
 */
export function sanitizeHtml(input = "") {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;");
}

/**
 * Sanitize a plain text string — strip HTML and normalize whitespace
 */
export function sanitizeString(input = "") {
  if (typeof input !== "string") return "";
  return input.trim().replace(/<[^>]*>/g, "").replace(/\s+/g, " ");
}

/**
 * Sanitize an email address — lowercase and trim
 */
export function sanitizeEmail(email = "") {
  return String(email).toLowerCase().trim();
}

/**
 * Sanitize a search query — remove special SQL/regex characters
 */
export function sanitizeSearchQuery(query = "") {
  return String(query)
    .trim()
    .replace(/[%_\\;'"]/g, "")
    .substring(0, 200);
}

/**
 * Sanitize a URL — only allow http/https protocols
 */
export function sanitizeUrl(url = "") {
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

/**
 * Sanitize AI output before storing/displaying
 */
export function sanitizeAiResponse(text = "") {
  return sanitizeString(text).substring(0, 10000);
}
