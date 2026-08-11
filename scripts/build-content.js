/**
 * Summerhill Pools content build script.
 *
 * Runs automatically on every Netlify build (see netlify.toml). Reads the
 * CMS-managed content in /content/products and /content/blog and writes the
 * generated HTML into:
 *   - pages/shop.html          (product grid, between CMS:PRODUCTS markers)
 *   - pages/pool-buyers-guide.html (blog card grid, between CMS:BLOG markers)
 *   - pages/blog-<slug>.html   (one file per blog post, full page)
 *   - sitemap.xml              (regenerated to include current blog posts)
 *
 * Nothing outside those markers/files is touched. Editing any other page on
 * the site works exactly as before, by hand.
 *
 * Safe to run repeatedly (idempotent) and safe to run with zero content
 * files present (renders nothing rather than erroring).
 */
const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const { marked } = require("marked");

const ROOT = path.join(__dirname, "..");
const SITE_URL = "https://www.summerhillpools.com.au";

function readCollection(dir) {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) return [];
  return fs
    .readdirSync(full)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const raw = fs.readFileSync(path.join(full, f), "utf8");
      const { data, content } = matter(raw);
      return { ...data, body: content.trim(), _file: f, _slug: f.replace(/\.md$/, "") };
    });
}

function esc(str) {
  return String(str ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function replaceBetweenMarkers(html, startMarker, endMarker, inner) {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker);
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`Markers ${startMarker} / ${endMarker} not found or out of order`);
  }
  return (
    html.slice(0, start + startMarker.length) +
    "\n" + inner + "\n        " +
    html.slice(end)
  );
}

// ---------------------------------------------------------------------
// PRODUCTS -> pages/shop.html
// ---------------------------------------------------------------------
const CATEGORY_LABEL = { equipment: "Equipment", chemicals: "Chemicals", accessories: "Accessories" };
const CATEGORY_ICON = {
  equipment: `<path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>`,
  chemicals: `<path d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"/>`,
  accessories: `<path d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/>`,
};

function productCard(p) {
  const cat = CATEGORY_LABEL[p.category] ? p.category : "accessories";
  const priceDisplay = p.price && p.price !== "TBC" ? `$${p.price}` : "$TBC";
  const media = p.image
    ? `<img src="../${esc(p.image)}" alt="${esc(p.title)}" class="product-card__img" loading="lazy" />`
    : `<div class="product-card__placeholder"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="0.8">${CATEGORY_ICON[cat]}</svg></div>`;

  return `        <div class="product-card fade-in" data-cat="${cat}">
          <div class="product-card__img-wrap">
            ${media}
            <div class="product-card__badge">Coming Soon</div>
          </div>
          <div class="product-card__info">
            <p class="product-card__cat label">${CATEGORY_LABEL[cat]}</p>
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.description)}</p>
            <div class="product-card__price"><span class="price-placeholder">${esc(priceDisplay)}</span></div>
            <button class="btn btn--primary" disabled style="width:100%; opacity:0.5; cursor:not-allowed;">Coming Soon</button>
          </div>
        </div>`;
}

function buildShop() {
  const shopPath = path.join(ROOT, "pages/shop.html");
  let html = fs.readFileSync(shopPath, "utf8");

  const products = readCollection("content/products").sort((a, b) => {
    const catOrder = ["equipment", "chemicals", "accessories"];
    const ci = catOrder.indexOf(a.category) - catOrder.indexOf(b.category);
    if (ci !== 0) return ci;
    return (a.order ?? 99) - (b.order ?? 99);
  });

  const inner = products.length
    ? products.map(productCard).join("\n\n")
    : `        <p style="grid-column:1/-1; text-align:center; color:var(--text-light); padding:3rem 0;">Products are being added. Check back soon.</p>`;

  html = replaceBetweenMarkers(html, "<!-- CMS:PRODUCTS:START -->", "<!-- CMS:PRODUCTS:END -->", inner);
  fs.writeFileSync(shopPath, html);
  console.log(`shop.html: wrote ${products.length} product(s)`);
  return products;
}

// ---------------------------------------------------------------------
// BLOG -> pool-buyers-guide.html grid + individual pages/blog-<slug>.html
// ---------------------------------------------------------------------
function fmtDate(d) {
  const date = new Date(d);
  if (isNaN(date)) return "";
  return date.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

function blogCard(post) {
  const img = post.image
    ? `<img src="../${esc(post.image)}" alt="${esc(post.title)}" class="content-card__img" loading="lazy" />`
    : `<div class="content-card__img" style="background:var(--lavender); display:flex; align-items:center; justify-content:center;"><span style="font-family:var(--serif); font-size:1.1rem; color:var(--navy); opacity:0.5;">Summerhill Pools</span></div>`;
  return `        <div class="content-card fade-in">
          ${img}
          <div class="content-card__body">
            <p class="label" style="color:var(--blush); margin-bottom:0.4rem;">${esc(fmtDate(post.date))}</p>
            <h3>${esc(post.title)}</h3>
            <p>${esc(post.excerpt)}</p>
            <a href="blog-${esc(post._slug)}.html" class="btn btn--outline-dark" style="margin-top:1rem;">Read More</a>
          </div>
        </div>`;
}

function extractShell(referenceHtml) {
  // Everything up to and including the mobile nav panel (head + nav).
  const navEnd = referenceHtml.indexOf('  <!-- PAGE HERO -->');
  if (navEnd === -1) throw new Error("Could not find PAGE HERO marker in reference page");
  const head = referenceHtml.slice(0, navEnd);

  // Everything from the CTA/footer section to the end of the file.
  const footerStart = referenceHtml.indexOf('  <!-- CTA -->');
  if (footerStart === -1) throw new Error("Could not find CTA marker in reference page");
  const tail = referenceHtml.slice(footerStart);

  return { head, tail };
}

function blogPostPage(post, shell) {
  const title = `${post.title} | Summerhill Pools Buyers Guide`;
  const desc = post.excerpt || post.title;
  let head = shell.head;
  head = head.replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`);
  head = head.replace(/<meta name="description" content=".*?" \/>/, `<meta name="description" content="${esc(desc)}" />`);
  head = head.replace(/<link rel="canonical" href=".*?" \/>/, `<link rel="canonical" href="${SITE_URL}/pages/blog-${esc(post._slug)}.html" />`);
  head = head.replace(/<meta property="og:title" content=".*?" \/>/, `<meta property="og:title" content="${esc(title)}" />`);
  head = head.replace(/<meta property="og:description" content=".*?" \/>/, `<meta property="og:description" content="${esc(desc)}" />`);
  head = head.replace(/<meta property="og:url" content=".*?" \/>/, `<meta property="og:url" content="${SITE_URL}/pages/blog-${esc(post._slug)}.html" />`);
  // "Buyers Guide" nav item should read active on blog post pages
  head = head.replace('<a href="pool-buyers-guide.html">Buyers Guide</a>', '<a href="pool-buyers-guide.html" class="active">Buyers Guide</a>');

  const heroImg = post.image
    ? `<div class="page-hero__bg"><img src="../${esc(post.image)}" alt="" /></div>`
    : "";

  const bodyHtml = marked.parse(post.body || "");

  const article = `
  <!-- PAGE HERO -->
  <section class="page-hero">
    ${heroImg}
    <div class="page-hero__content container">
      <nav aria-label="Breadcrumb" class="breadcrumb">
        <a href="../index.html">Home</a>
        <span>/</span>
        <a href="pool-buyers-guide.html">Buyers Guide</a>
        <span>/</span>
        <span>${esc(post.title)}</span>
      </nav>
      <p class="label text-white" style="color:var(--blush)!important; margin-top:1rem; margin-bottom:0.8rem;">${esc(fmtDate(post.date))}</p>
      <h1>${esc(post.title)}</h1>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="prose fade-in" style="max-width:760px; margin:0 auto;">
        ${bodyHtml}
        <p style="margin-top:2.5rem;"><a href="pool-buyers-guide.html" class="btn btn--outline-dark">&larr; Back to the Buyers Guide</a></p>
      </div>
    </div>
  </section>
`;

  return head + article + shell.tail;
}

function buildBlog() {
  const guidePath = path.join(ROOT, "pages/pool-buyers-guide.html");
  let guideHtml = fs.readFileSync(guidePath, "utf8");
  const shell = extractShell(guideHtml);

  const posts = readCollection("content/blog")
    .filter((p) => p.title && p.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  // Regenerate the blog grid on the buyers guide page
  const inner = posts.length
    ? posts.map(blogCard).join("\n\n")
    : `        <p style="grid-column:1/-1; text-align:center; color:var(--text-light); padding:2rem 0;">New posts are on the way.</p>`;
  guideHtml = replaceBetweenMarkers(guideHtml, "<!-- CMS:BLOG:START -->", "<!-- CMS:BLOG:END -->", inner);
  fs.writeFileSync(guidePath, guideHtml);
  console.log(`pool-buyers-guide.html: wrote ${posts.length} post card(s)`);

  // Remove stale generated post pages no longer present in content/blog
  const pagesDir = path.join(ROOT, "pages");
  const currentSlugs = new Set(posts.map((p) => `blog-${p._slug}.html`));
  fs.readdirSync(pagesDir)
    .filter((f) => f.startsWith("blog-") && f.endsWith(".html"))
    .forEach((f) => {
      if (!currentSlugs.has(f)) {
        fs.unlinkSync(path.join(pagesDir, f));
        console.log(`  removed stale post page: ${f}`);
      }
    });

  // Write current post pages
  posts.forEach((post) => {
    const outPath = path.join(pagesDir, `blog-${post._slug}.html`);
    fs.writeFileSync(outPath, blogPostPage(post, shell));
  });
  console.log(`  wrote ${posts.length} individual post page(s)`);

  return posts;
}

// ---------------------------------------------------------------------
// SITEMAP
// ---------------------------------------------------------------------
function buildSitemap() {
  const glob = (dir, out) => {
    for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      if (entry.isDirectory()) glob(path.join(dir, entry.name), out);
      else if (entry.name.endsWith(".html")) out.push(path.join(dir, entry.name).replace(/\\/g, "/"));
    }
  };
  const files = ["index.html"];
  glob("pages", files);

  const today = new Date().toISOString().slice(0, 10);
  const rows = files
    .filter((f) => f !== "404.html")
    .map((f) => {
      const loc = f === "index.html" ? `${SITE_URL}/` : `${SITE_URL}/${f}`;
      const priority = f === "index.html" ? "1.0" : f.split("/").length > 2 ? "0.6" : "0.8";
      return `  <url><loc>${loc}</loc><lastmod>${today}</lastmod><priority>${priority}</priority></url>`;
    });

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    rows.join("\n") +
    "\n</urlset>\n";
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), xml);
  console.log(`sitemap.xml: ${rows.length} urls`);
}

// ---------------------------------------------------------------------
buildShop();
buildBlog();
buildSitemap();
console.log("content build complete");
