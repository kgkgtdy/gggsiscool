// Loads the whole site (index.html) from GitHub into the current page.
(async () => {
  const REPO = "kgkgtdy/gggsiscool";
  const GMAS = "https://raw.githubusercontent.com/kgkgtdy/GmasGggs/main/";
  // Use the same version (branch or commit) that this loader was opened from.
  const own = document.currentScript && document.currentScript.src;
  const BASE = window.GGGS_BASE || (own ? new URL("./", own).href : "https://cdn.jsdelivr.net/gh/" + REPO + "@main/");

  // Fetch an HTML file and point its relative links at the folder it came from.
  async function getPage(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status + " for " + url);
    const html = await res.text();
    const tag = '<base href="' + new URL("./", url).href + '">';
    return /<head[^>]*>/i.test(html)
      ? html.replace(/<head[^>]*>/i, (head) => head + tag)
      : tag + html;
  }

  // CDNs send .html as plain text, so game frames get their HTML through srcdoc.
  const src = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "src");
  Object.defineProperty(HTMLIFrameElement.prototype, "src", {
    configurable: true,
    get: src.get,
    set(value) {
      const url = new URL(value, document.baseURI).href;
      if (/[?&]gggsPlayer=1/.test(url)) {
        // The Baldi player is index.html again, with a flag instead of a ?query.
        getPage(BASE + "index.html")
          .then((html) => { this.srcdoc = "<script>window.GGGS_PLAYER=true<\/script>" + html; })
          .catch((err) => { this.srcdoc = "<p>" + err.message + "</p>"; });
      } else if ((url.startsWith(BASE) || url.startsWith(GMAS)) && /\.html($|[?#])/i.test(url)) {
        getPage(url)
          .then((html) => { this.srcdoc = html; })
          .catch((err) => { this.srcdoc = "<p>" + err.message + "</p>"; });
      } else {
        src.set.call(this, value);
      }
    },
  });

  try {
    const html = await getPage(BASE + "index.html");
    document.open();
    document.write(html);
    document.close();
  } catch (err) {
    document.body.textContent = "Loading failed: " + err.message;
  }
})();
