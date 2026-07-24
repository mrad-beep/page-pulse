const axios = require("axios");
const cheerio = require("cheerio");

const TIMEOUT_MS = 8000;
const MAX_BYTES = 5 * 1024 * 1024; // 5MB safety cap on downloaded pages

class AnalyzeError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code; // "TIMEOUT" | "NOT_HTML" | "FETCH_FAILED"
  }
}

/**
 * Fetches a URL and returns a vitals report about the page.
 * Throws AnalyzeError for timeouts, non-HTML responses, and fetch failures
 * so the API layer can map each to the right user-facing message.
 */
async function analyzePage(url) {
  const startedAt = Date.now();
  let response;

  try {
    response = await axios.get(url, {
      timeout: TIMEOUT_MS,
      maxContentLength: MAX_BYTES,
      maxRedirects: 5,
      responseType: "text",
      // Accept any status so we can report it instead of throwing on 4xx/5xx.
      validateStatus: () => true,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PagePulse/1.0; +https://digitalheroesco.com)",
        Accept: "text/html,application/xhtml+xml",
      },
    });
  } catch (err) {
    if (err.code === "ECONNABORTED") {
      throw new AnalyzeError("Website took too long to respond.", "TIMEOUT");
    }
    throw new AnalyzeError(
      "Could not reach that website. Please check the URL and try again.",
      "FETCH_FAILED"
    );
  }

  const responseTime = Date.now() - startedAt;

  const contentType = String(response.headers["content-type"] || "");
  if (!contentType.includes("text/html")) {
    throw new AnalyzeError(
      "This URL does not contain an HTML page.",
      "NOT_HTML"
    );
  }

  const html = typeof response.data === "string" ? response.data : "";
  const $ = cheerio.load(html);

  const title = $("title").first().text().trim() || null;

  const metaDescription =
    $('meta[name="description"]').attr("content")?.trim() ||
    $('meta[property="og:description"]').attr("content")?.trim() ||
    null;

  const h1Count = $("h1").length;

  let imagesWithoutAlt = 0;
  $("img").each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") {
      imagesWithoutAlt += 1;
    }
  });

  // Approximate word count from visible text only.
  $("script, style, noscript").remove();
  const bodyText = $("body").text() || $.root().text();
  const wordCount = bodyText
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean).length;

  return {
    status: response.status,
    responseTime: `${responseTime} ms`,
    title,
    metaDescription,
    h1Count,
    imagesWithoutAlt,
    wordCount,
  };
}

module.exports = { analyzePage, AnalyzeError };
