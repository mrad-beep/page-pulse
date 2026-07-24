/**
 * Validates that a string is a well-formed, fetchable HTTP(S) URL.
 * Returns { valid: true } or { valid: false, reason: string }.
 */
function validateUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) {
    return { valid: false, reason: "Please enter a valid URL." };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch (err) {
    return { valid: false, reason: "Please enter a valid URL." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { valid: false, reason: "Please enter a valid URL." };
  }

  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    return { valid: false, reason: "Please enter a valid URL." };
  }

  return { valid: true, url: parsed.toString() };
}

module.exports = { validateUrl };
