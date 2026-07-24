const path = require("path");
const express = require("express");
const { validateUrl } = require("./lib/validateUrl");
const { analyzePage, AnalyzeError } = require("./lib/analyzePage");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/analyze", async (req, res) => {
  const { url } = req.query;
  await handleAnalyze(url, res);
});

app.post("/analyze", async (req, res) => {
  const { url } = req.body || {};
  await handleAnalyze(url, res);
});

async function handleAnalyze(url, res) {
  const check = validateUrl(url);
  if (!check.valid) {
    return res.status(400).json({ error: check.reason });
  }

  try {
    const report = await analyzePage(check.url);
    return res.status(200).json(report);
  } catch (err) {
    if (err instanceof AnalyzeError) {
      const statusByCode = { TIMEOUT: 504, NOT_HTML: 422, FETCH_FAILED: 502 };
      return res.status(statusByCode[err.code] || 502).json({ error: err.message });
    }
    // Catch-all so the app never crashes on an unexpected error.
    console.error("Unexpected /analyze error:", err);
    return res.status(500).json({ error: "Something went wrong analyzing that page." });
  }
}

// Never let an unhandled error crash the process.
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Something went wrong." });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Page Pulse running at http://localhost:${PORT}`);
  });
}

module.exports = app;
