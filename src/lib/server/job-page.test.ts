import { describe, expect, it } from "vitest";
import { checkJobUrl, extractJobText, isPublicAddress } from "./job-page";

describe("isPublicAddress", () => {
  it("rejects loopback, private, link-local and metadata addresses", () => {
    for (const address of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
      expect(isPublicAddress(address), address).toBe(false);
    }
  });
  it("accepts public addresses", () => {
    for (const address of ["8.8.8.8", "151.101.1.1", "2606:4700::1111"]) expect(isPublicAddress(address), address).toBe(true);
  });
});

describe("checkJobUrl", () => {
  it("accepts a normal https link", () => {
    expect(checkJobUrl("https://jobs.example.com/ai-engineer").hostname).toBe("jobs.example.com");
  });
  it("rejects other schemes, credentials, odd ports and private IP literals", () => {
    for (const url of ["file:///etc/passwd", "ftp://example.com", "https://user:pw@example.com", "http://example.com:8080", "http://127.0.0.1/", "http://[::1]/", "not a url"]) {
      expect(() => checkJobUrl(url), url).toThrow();
    }
  });
});

describe("extractJobText", () => {
  it("prefers the JobPosting structured data", () => {
    const html = `<html><head><script type="application/ld+json">{"@context":"https://schema.org","@type":"JobPosting","title":"AI Engineer","hiringOrganization":{"name":"Acme"},"description":"<p>Build RAG features.</p><ul><li>Python</li><li>Evals</li></ul>"}</script></head><body><nav>Menu</nav><p>Cookie banner</p></body></html>`;
    expect(extractJobText(html)).toBe("AI Engineer at Acme\n\nBuild RAG features.\n- Python\n- Evals");
  });
  it("falls back to the main content without scripts or navigation", () => {
    const html = `<body><nav>Home Jobs</nav><main><h1>Data Engineer</h1><p>Own our pipelines.</p><script>track()</script></main><footer>Imprint</footer></body>`;
    expect(extractJobText(html)).toBe("Data Engineer\nOwn our pipelines.");
  });
});
