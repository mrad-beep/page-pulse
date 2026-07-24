# Deployed link : https://page-pulse-3.onrender.com/ 
# Page Pulse

Enter any website URL and get an instant vitals report: HTTP status, response time, page title, meta description, H1 count, images missing alt text, and approximate word count.

## Project setup

- **Backend:** Node.js + Express
- **HTML parsing:** Cheerio
- **HTTP requests:** Axios
- **Testing:** Jest + Supertest + Nock (mocked HTTP, no real network calls in tests)
- **Frontend:** Single static HTML/CSS/JS page served by Express (no build step)

## Installation

```bash
npm install
```

## How to run

```bash
npm start
```

The app runs at `http://localhost:3000`. Open it in a browser — the UI and API are served from the same Express app.

## Run tests

```bash
npm test
```

## API documentation

### `GET /analyze?url=<website-url>`
### `POST /analyze` with JSON body `{ "url": "<website-url>" }`

Both accept a URL, fetch it, and return a vitals report.

**Success response — `200 OK`**

```json
{
  "status": 200,
  "responseTime": "320 ms",
  "title": "Example Domain",
  "metaDescription": "Example description",
  "h1Count": 1,
  "imagesWithoutAlt": 2,
  "wordCount": 540
}
```

**Error responses** — the app never crashes; every failure returns a JSON error with a specific status code:

| Case | Status | Body |
|---|---|---|
| Missing or malformed URL | `400` | `{ "error": "Please enter a valid URL." }` |
| Request timed out (8s) | `504` | `{ "error": "Website took too long to respond." }` |
| Response isn't HTML (e.g. a PDF) | `422` | `{ "error": "This URL does not contain an HTML page." }` |
| Host unreachable / connection failed | `502` | `{ "error": "Could not reach that website. Please check the URL and try again." }` |
| Unexpected internal error | `500` | `{ "error": "Something went wrong analyzing that page." }` |

## Design decisions

1. **I used Axios with `validateStatus: () => true`** instead of letting it throw on 4xx/5xx responses, so a page that legitimately returns a 404 or 500 still gets analyzed and reported, rather than being treated as a hard failure.
2. **I used Cheerio to parse HTML** and separated all fetching/parsing logic into `lib/analyzePage.js` and URL validation into `lib/validateUrl.js`, keeping `server.js` as a thin HTTP layer. This made the core logic directly unit-testable and kept the Express routes focused on request/response handling and status-code mapping.
3. **I mocked all HTTP calls in tests with Nock** instead of hitting real websites, so the test suite is fast, deterministic, and doesn't depend on any external site staying online or reachable from CI.

## Notes

- The 8-second timeout and 5MB response size cap are there to keep the app responsive against slow or huge pages.
- Word count is computed from visible body text only, after stripping `<script>`, `<style>`, and `<noscript>` content.
