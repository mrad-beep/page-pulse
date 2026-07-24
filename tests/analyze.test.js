const nock = require("nock");
const request = require("supertest");
const app = require("../server");

describe("GET /analyze", () => {
  afterEach(() => {
    nock.cleanAll();
  });

  test("happy path: returns a full vitals report for a valid HTML page", async () => {
    const html = `
      <html>
        <head>
          <title>Example Domain</title>
          <meta name="description" content="Example description" />
        </head>
        <body>
          <h1>Welcome</h1>
          <img src="a.png" alt="A logo" />
          <img src="b.png" />
          <p>${"word ".repeat(50)}</p>
        </body>
      </html>
    `;

    nock("https://example-happy.com")
      .get("/")
      .reply(200, html, { "Content-Type": "text/html; charset=utf-8" });

    const res = await request(app).get("/analyze").query({ url: "https://example-happy.com/" });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(200);
    expect(res.body.title).toBe("Example Domain");
    expect(res.body.metaDescription).toBe("Example description");
    expect(res.body.h1Count).toBe(1);
    expect(res.body.imagesWithoutAlt).toBe(1);
    expect(res.body.wordCount).toBeGreaterThan(40);
    expect(res.body.responseTime).toMatch(/^\d+ ms$/);
  });

  test("failure case: invalid URL returns 400 with a clear message", async () => {
    const res = await request(app).get("/analyze").query({ url: "abc123" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Please enter a valid URL.");
  });

  test("failure case: missing URL returns 400 with a clear message", async () => {
    const res = await request(app).get("/analyze");

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Please enter a valid URL.");
  });

  test("failure case: non-HTML page returns 422 with a clear message", async () => {
    nock("https://example-pdf.com")
      .get("/file.pdf")
      .reply(200, "%PDF-1.4 ...", { "Content-Type": "application/pdf" });

    const res = await request(app)
      .get("/analyze")
      .query({ url: "https://example-pdf.com/file.pdf" });

    expect(res.status).toBe(422);
    expect(res.body.error).toBe("This URL does not contain an HTML page.");
  });

  test("failure case: timeout returns 504 with a clear message", async () => {
    nock("https://example-slow.com")
      .get("/")
      .replyWithError({ code: "ECONNABORTED", message: "timeout of 8000ms exceeded" });

    const res = await request(app).get("/analyze").query({ url: "https://example-slow.com/" });

    expect(res.status).toBe(504);
    expect(res.body.error).toBe("Website took too long to respond.");
  });

  test("app never crashes on an unreachable host", async () => {
    nock("https://example-down.com").get("/").replyWithError("getaddrinfo ENOTFOUND");

    const res = await request(app).get("/analyze").query({ url: "https://example-down.com/" });

    expect(res.status).toBe(502);
    expect(res.body.error).toBeTruthy();
  });
});
