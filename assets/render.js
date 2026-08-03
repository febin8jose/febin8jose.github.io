/* ==========================================================================
   Febin Jose — content renderer
   --------------------------------------------------------------------------
   Reads the JSON files in /content and builds the page from them.

   SECURITY NOTE: every value from JSON is inserted with textContent or
   setAttribute — never innerHTML. That means content cannot inject markup or
   script into the page, even if a file is edited carelessly. Keep it that way.

   Link hrefs are validated against a scheme allowlist (see safeHref) so a
   javascript: URL in a content file cannot become a clickable link.
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------------------------------------------------------- helpers */

  var BASE = (function () {
    // Works whether the site is served from a domain root or a subfolder.
    var s = document.querySelector('script[src*="render.js"]');
    if (!s) return "";
    return s.getAttribute("src").replace(/assets\/render\.js.*$/, "");
  })();

  function el(tag, className, text) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined && text !== null && text !== "") n.textContent = String(text);
    return n;
  }

  var SAFE_SCHEMES = ["http:", "https:", "mailto:", "tel:"];

  /* Returns a URL that is safe to put in an href, or null.
     Rejects: javascript:/data:/vbscript:/file: and anything else outside the
     allowlist, control-character obfuscation ("java\tscript:"), and
     protocol-relative or backslash-prefixed targets that would silently point
     off-site. Absolute URLs are returned in normalised form, so what gets
     written to the DOM is exactly what was validated. */
  function safeHref(value) {
    if (!value) return null;

    // Strip control characters first — browsers ignore them inside URLs, so
    // "java\tscript:alert(1)" would otherwise execute.
    var v = String(value).replace(/[\u0000-\u001F\u007F-\u009F]/g, "").trim();
    if (!v) return null;

    // No scheme at all: treat as a same-origin relative path.
    if (!/^[a-z][a-z0-9+.\-]*:/i.test(v)) {
      // "//host" and "\\host" are not relative — they leave the site.
      if (/^[\\/]{2}/.test(v) || /^\\/.test(v)) return null;
      return v;
    }

    // Scheme present: it must be on the allowlist.
    try {
      var u = new URL(v);
      return SAFE_SCHEMES.indexOf(u.protocol) === -1 ? null : u.href;
    } catch (e) {
      return null;
    }
  }

  function externalLink(href, className, text) {
    var safe = safeHref(href);
    var n = el(safe ? "a" : "span", className, text);
    if (safe) {
      n.setAttribute("href", safe);
      if (/^https?:/i.test(safe)) {
        n.setAttribute("target", "_blank");
        n.setAttribute("rel", "noopener noreferrer");
      }
    }
    return n;
  }

  /* Resolves a path from a content file to something safe to load from this
     site. Only same-origin relative paths are allowed — a content file must not
     be able to point an <img> at a third party (that would leak every
     visitor's IP and User-Agent to it). Note /^\/+/ strips ALL leading
     slashes: stripping only one turns "///evil.com/x" into "//evil.com/x",
     which the browser reads as an absolute off-site URL. */
  function localPath(value) {
    if (!value) return null;
    var v = String(value).replace(/[\u0000-\u001F\u007F-\u009F]/g, "").trim();
    if (!v) return null;
    if (/^[\\/]{2}/.test(v) || /^\\/.test(v)) return null;      // //host, \\host
    if (/^[a-z][a-z0-9+.\-]*:/i.test(v)) return null;           // any scheme
    return BASE + v.replace(/^\/+/, "");
  }

  /* Same idea for a link target that may legitimately be either a local file
     or an absolute URL. Uses safeHref's OWN return value, so what lands in the
     DOM is exactly what was validated. */
  function resolveHref(value) {
    var safe = safeHref(value);
    if (!safe) return null;
    if (/^[a-z][a-z0-9+.\-]*:/i.test(safe)) return safe;        // already absolute
    return BASE + safe.replace(/^\/+/, "");
  }

  function fill(id, value) {
    var n = document.getElementById(id);
    if (n && value !== undefined && value !== null) n.textContent = String(value);
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
    return node;
  }

  function list(arr) {
    return Array.isArray(arr) ? arr : [];
  }

  /* Headline with one highlighted phrase, e.g. "reliable" in accent colour. */
  function headline(node, text, highlight) {
    if (!node) return;
    clear(node);
    var t = String(text || "");
    var h = String(highlight || "");
    var i = h ? t.indexOf(h) : -1;
    if (i === -1) {
      node.textContent = t;
      return;
    }
    node.appendChild(document.createTextNode(t.slice(0, i)));
    node.appendChild(el("span", "accent", h));
    node.appendChild(document.createTextNode(t.slice(i + h.length)));
  }

  /* ------------------------------------------------------------------ icons */
  /* Inline SVG paths, keyed by name. Content files pick a key; the markup
     itself never comes from JSON. */

  var ICONS = {
    server: ['rect|x=2,y=3,width=20,height=7,rx=2', 'rect|x=2,y=14,width=20,height=7,rx=2',
             'line|x1=6,y1=6.5,x2=6.01,y2=6.5', 'line|x1=6,y1=17.5,x2=6.01,y2=17.5'],
    shield: ['path|d=M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'path|d=m9 12 2 2 4-4'],
    cloud:  ['path|d=M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.2 9.2 4.5 4.5 0 0 0 6.5 19z'],
    code:   ['polyline|points=16 18 22 12 16 6', 'polyline|points=8 6 2 12 8 18'],
    cap:    ['path|d=M22 10 12 5 2 10l10 5 10-5z', 'path|d=M6 12v5c0 1 2.7 2.5 6 2.5s6-1.5 6-2.5v-5'],
    award:  ['circle|cx=12,cy=8,r=6', 'path|d=m8.2 13.4-1.5 8L12 18.5l5.3 2.9-1.5-8'],
    network:['rect|x=2,y=2,width=20,height=8,rx=2', 'rect|x=2,y=14,width=20,height=8,rx=2',
             'line|x1=6,y1=6,x2=6.01,y2=6', 'line|x1=6,y1=18,x2=6.01,y2=18'],
    mail:   ['rect|x=2,y=4,width=20,height=16,rx=2', 'path|d=m2 7 10 6 10-6'],
    phone:  ['path|d=M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z'],
    linkedin:['path|d=M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z',
              'rect|x=2,y=9,width=4,height=12', 'circle|cx=4,cy=4,r=2'],
    github: ['path|d=M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 0 0-.9-2.6c3-.3 6.2-1.5 6.2-6.7A5.2 5.2 0 0 0 19.9 5a4.9 4.9 0 0 0-.1-3.6s-1.1-.3-3.7 1.4a12.7 12.7 0 0 0-6.6 0C6.9 1.1 5.8 1.4 5.8 1.4A4.9 4.9 0 0 0 5.7 5a5.2 5.2 0 0 0-1.4 3.6c0 5.2 3.2 6.4 6.2 6.7a3.4 3.4 0 0 0-.9 2.6V22'],
    location:['path|d=M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z', 'circle|cx=12,cy=10,r=3'],
    wrench: ['path|d=M14.7 6.3a4 4 0 1 0 5 5L21 21H3l9.7-9.7a4 4 0 0 1 2-5z'],
    lock:   ['rect|x=4,y=11,width=16,height=10,rx=2', 'path|d=M8 11V7a4 4 0 0 1 8 0v4'],
    database:['ellipse|cx=12,cy=5,rx=8,ry=3', 'path|d=M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5',
              'path|d=M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6']
  };

  var SVG_NS = "http://www.w3.org/2000/svg";

  function icon(name) {
    /* hasOwnProperty, not ICONS[name] — otherwise an icon value of
       "constructor" or "toString" returns an inherited non-array and the
       forEach below throws, blanking the whole page. */
    var own = Object.prototype.hasOwnProperty.call(ICONS, name);
    var parts = own && Array.isArray(ICONS[name]) ? ICONS[name] : ICONS.server;
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    parts.forEach(function (spec) {
      var bits = spec.split("|");
      var shape = document.createElementNS(SVG_NS, bits[0]);
      (bits[1] || "").split(",").forEach(function (pair) {
        var eq = pair.indexOf("=");
        if (eq > 0) shape.setAttribute(pair.slice(0, eq), pair.slice(eq + 1));
      });
      svg.appendChild(shape);
    });
    return svg;
  }

  /* ------------------------------------------------------------ small parts */

  function tagPills(node, items, accent) {
    if (!node) return;
    clear(node);
    node.className = accent ? "tags tags--accent" : "tags";
    list(items).forEach(function (t) {
      node.appendChild(el("li", null, t));
    });
  }

  function bulletList(items) {
    var ul = el("ul", "bullets");
    list(items).forEach(function (b) {
      ul.appendChild(el("li", null, b));
    });
    return ul;
  }

  function plainCard(item) {
    var card = el("article", "card reveal");
    card.appendChild(el("h3", null, item.title));
    card.appendChild(el("p", null, item.text || item.detail));
    return card;
  }

  function iconCard(item) {
    var card = el("article", "card reveal");
    var box = el("div", "card__icon");
    box.appendChild(icon(item.icon));
    card.appendChild(box);
    card.appendChild(el("h3", null, item.title));
    card.appendChild(el("p", null, item.text || item.detail));
    return card;
  }

  function statCard(s) {
    var card = el("div", "card stat");
    card.appendChild(el("strong", null, s.value));
    card.appendChild(el("span", null, s.label));
    return card;
  }

  function heroMeta(node, stats) {
    if (!node) return;
    clear(node);
    list(stats).forEach(function (s) {
      var d = el("div");
      d.appendChild(el("strong", null, s.value));
      d.appendChild(document.createTextNode(" " + (s.label || "")));
      node.appendChild(d);
    });
  }

  function grid(node, items, builder) {
    if (!node) return;
    clear(node);
    list(items).forEach(function (i) {
      node.appendChild(builder(i));
    });
  }

  /* ------------------------------------------------------------ data loader */

  var loaded = {};

  function load(name) {
    if (loaded[name]) return loaded[name];
    loaded[name] = fetch(BASE + "content/" + name + ".json", { cache: "no-cache" })
      .then(function (r) {
        if (!r.ok) throw new Error(name + ".json returned " + r.status);
        return r.json();
      })
      .catch(function (err) {
        // Drop the cached rejection so a transient failure isn't permanent.
        delete loaded[name];
        throw err;
      });
    return loaded[name];
  }

  function warn(message) {
    if (document.getElementById("content-warning")) return;
    var bar = el("div", null, message);
    bar.id = "content-warning";
    bar.setAttribute("role", "status");
    bar.style.cssText =
      "background:#fff4e5;border-bottom:1px solid #ffd9a0;color:#7a4c00;" +
      "padding:10px 18px;font-size:.88rem;text-align:center";
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function fail(err) {
    /* eslint-disable-next-line no-console */
    console.error("[render]", err);
    var msg = String((err && err.message) || err);
    warn(
      /SyntaxError|JSON|Unexpected/i.test(msg)
        ? "A content file has a syntax error — check the browser console (F12) " +
          "for which one, then validate it. Details: " + msg
        : "Content could not be loaded (" + msg + "). If you opened this file " +
          "directly, serve the folder over HTTP instead — see SETUP.md."
    );
  }

  /* ------------------------------------------------------------- page: home */

  function renderHome(site, services, highlights, projects) {
    fill("hero-eyebrow", site.eyebrow);
    headline(document.getElementById("hero-headline"), site.headline, site.headline_highlight);
    fill("hero-role", site.subrole);
    fill("hero-intro", site.intro);
    heroMeta(document.getElementById("hero-meta"), site.stats);

    var img = document.getElementById("hero-photo");
    var heroSrc = localPath(site.photo);
    if (img && heroSrc) {
      img.setAttribute("src", heroSrc);
      img.setAttribute("alt", site.photo_alt || site.name || "");
    }

    var cv = document.getElementById("hero-resume");
    var cvHref = resolveHref(site.resume);
    if (cv && cvHref) cv.setAttribute("href", cvHref);

    fill("services-eyebrow", services.eyebrow);
    fill("services-heading", services.heading);
    fill("services-intro", services.intro);
    grid(document.getElementById("services-grid"), services.items, iconCard);

    fill("highlights-eyebrow", highlights.eyebrow);
    fill("highlights-heading", highlights.heading);
    grid(document.getElementById("highlights-grid"), highlights.items, plainCard);

    fill("projects-eyebrow", projects.eyebrow);
    fill("projects-heading", projects.heading);
    fill("projects-intro", projects.intro);

    var pWrap = clear(document.getElementById("projects-list"));
    if (pWrap) {
      var many = list(projects.items).length > 1;
      list(projects.items).forEach(function (p) {
        var card = el("div", "card reveal");
        card.style.padding = "32px";
        /* With one project the section heading already names it. With more
           than one, each card needs its own title or they're indistinguishable. */
        if (many) card.appendChild(el("h3", null, p.title));
        var bl = bulletList(p.bullets);
        bl.style.marginBottom = "20px";
        card.appendChild(bl);
        if (list(p.tags).length) {
          var tags = el("ul");
          tagPills(tags, p.tags, true);
          tags.style.marginBottom = "22px";
          card.appendChild(tags);
        }
        if (safeHref(p.link)) {
          card.appendChild(
            externalLink(p.link, "btn btn--ghost", (p.link_label || "View project") + " →")
          );
        }
        pWrap.appendChild(card);
      });
    }

    fill("cta-heading", site.cta_heading);
    fill("cta-text", site.cta_text);
    fill("cta-button", site.cta_button);
  }

  /* ------------------------------------------------------------ page: about */

  function renderAbout(about, education) {
    fill("about-eyebrow", about.eyebrow);
    fill("about-headline", about.headline);
    fill("about-intro", about.intro);

    var img = document.getElementById("about-photo");
    var aboutSrc = localPath(about.photo);
    if (img && aboutSrc) {
      img.setAttribute("src", aboutSrc);
      img.setAttribute("alt", about.photo_alt || "");
    }

    fill("about-story-heading", about.story_heading);
    var story = clear(document.getElementById("about-story"));
    if (story) {
      list(about.story).forEach(function (p) {
        story.appendChild(el("p", null, p));
      });
    }

    grid(document.getElementById("about-stats"), about.stats, statCard);

    fill("about-learning-heading", education.learning_heading);
    tagPills(document.getElementById("about-learning"), education.learning, true);
    fill("about-languages-heading", education.languages_heading);
    tagPills(document.getElementById("about-languages"), education.languages, false);

    fill("edu-eyebrow", education.eyebrow);
    fill("edu-heading", education.heading);
    grid(document.getElementById("edu-grid"), education.education, iconCard);

    var prog = document.getElementById("edu-progress");
    if (prog) {
      clear(prog);
      var strong = el("strong", null, "In progress: ");
      strong.style.color = "var(--text)";
      prog.appendChild(strong);
      prog.appendChild(document.createTextNode(education.in_progress || ""));
    }

    fill("about-cta-heading", about.cta_heading);
    fill("about-cta-text", about.cta_text);
    fill("about-cta-button", about.cta_button);
  }

  /* ----------------------------------------------------------- page: skills */

  function renderSkills(site, skills, experience, projects, education) {
    var cv = document.getElementById("skills-resume");
    var cvHref = resolveHref(site.resume);
    if (cv && cvHref) cv.setAttribute("href", cvHref);

    fill("core-heading", skills.core_heading);
    tagPills(document.getElementById("core-tags"), skills.core, true);

    fill("detail-eyebrow", skills.detail_eyebrow);
    fill("detail-heading", skills.detail_heading);

    var dl = clear(document.getElementById("skills-groups"));
    if (dl) {
      list(skills.groups).forEach(function (g) {
        var row = el("div", "skill-row reveal");
        row.appendChild(el("dt", null, g.label));
        row.appendChild(el("dd", null, g.detail));
        dl.appendChild(row);
      });
    }

    fill("exp-eyebrow", experience.eyebrow);
    fill("exp-heading", experience.heading);

    var tl = clear(document.getElementById("exp-timeline"));
    if (tl) {
      list(experience.jobs).forEach(function (j) {
        var item = el("div", "timeline__item reveal");
        var meta = [j.period, j.location].filter(Boolean).join(" · ");
        item.appendChild(el("div", "timeline__meta", meta));
        item.appendChild(el("h3", null, j.role));
        item.appendChild(el("div", "timeline__org", j.org));
        item.appendChild(bulletList(j.bullets));
        tl.appendChild(item);
      });
    }

    fill("ach-heading", experience.achievements_heading);
    grid(document.getElementById("ach-grid"), experience.achievements, plainCard);

    fill("proj-eyebrow", projects.eyebrow);
    fill("proj-heading", projects.heading);

    var pWrap = clear(document.getElementById("proj-list"));
    if (pWrap) {
      list(projects.items).forEach(function (p) {
        var card = el("div", "card reveal");
        card.style.padding = "32px";
        card.appendChild(el("h3", null, p.title));
        var bl = bulletList(p.bullets);
        bl.style.marginBottom = "20px";
        card.appendChild(bl);
        if (safeHref(p.link)) {
          card.appendChild(
            externalLink(p.link, "btn btn--ghost", (p.link_label || "View project") + " →")
          );
        }
        pWrap.appendChild(card);
      });
    }

    fill("cert-eyebrow", education.cert_eyebrow);
    fill("cert-heading", education.cert_heading);
    grid(document.getElementById("cert-grid"), education.certifications, plainCard);
  }

  /* ---------------------------------------------------------- page: contact */

  function renderContact(site, contact) {
    fill("contact-eyebrow", contact.eyebrow);
    fill("contact-headline", contact.headline);
    fill("contact-intro", contact.intro);
    fill("channels-heading", contact.channels_heading);

    var ul = clear(document.getElementById("channels"));
    if (ul) {
      list(contact.channels).forEach(function (c) {
        var li = el("li");
        var safe = safeHref(c.href);
        var row;
        if (safe) {
          row = el("a");
          row.setAttribute("href", safe);
          if (/^https?:/i.test(safe)) {
            row.setAttribute("target", "_blank");
            row.setAttribute("rel", "noopener noreferrer");
          }
        } else {
          row = el("span", "static");
        }
        row.appendChild(icon(c.icon));
        var text = el("span");
        text.appendChild(el("span", "label", c.label));
        text.appendChild(el("span", "value", c.value));
        row.appendChild(text);
        li.appendChild(row);
        ul.appendChild(li);
      });
    }

    var cv = document.getElementById("contact-resume");
    var cvHref = resolveHref(site.resume);
    if (cv && cvHref) cv.setAttribute("href", cvHref);

    fill("open-heading", contact.open_heading);
    var openWrap = clear(document.getElementById("open-to"));
    if (openWrap) {
      list(contact.open_to).forEach(function (item) {
        openWrap.appendChild(el("li", null, item));
      });
    }
    fill("response-heading", contact.response_heading);
    fill("response-text", contact.response);
    fill("based-heading", contact.based_heading);
    fill("based-text", contact.based_in);
  }

  /* ------------------------------------------------------------- dispatcher */

  function brand(site) {
    document.querySelectorAll("[data-brand-name]").forEach(function (n) {
      n.textContent = site.name || "";
    });
    document.querySelectorAll("[data-brand-initials]").forEach(function (n) {
      n.textContent = site.initials || "";
    });
    document.querySelectorAll("[data-footer-location]").forEach(function (n) {
      n.textContent = site.location || "";
    });
    document.querySelectorAll("[data-linkedin]").forEach(function (n) {
      var safe = safeHref(site.linkedin);
      if (safe) n.setAttribute("href", safe);
    });
  }

  function start() {
    var page = document.body.getAttribute("data-page");

    var jobs = {
      home:    ["site", "services", "highlights", "projects"],
      about:   ["about", "education"],
      skills:  ["site", "skills", "experience", "projects", "education"],
      contact: ["site", "contact"]
    }[page];

    if (!jobs) return;

    // site.json is always needed for the header/footer brand.
    var needed = jobs.indexOf("site") === -1 ? ["site"].concat(jobs) : jobs;

    Promise.all(needed.map(load))
      .then(function (data) {
        var byName = {};
        needed.forEach(function (n, i) { byName[n] = data[i]; });

        brand(byName.site);

        if (page === "home") {
          renderHome(byName.site, byName.services, byName.highlights, byName.projects);
        } else if (page === "about") {
          renderAbout(byName.about, byName.education);
        } else if (page === "skills") {
          renderSkills(byName.site, byName.skills, byName.experience, byName.projects, byName.education);
        } else if (page === "contact") {
          renderContact(byName.site, byName.contact);
        }

        document.dispatchEvent(new CustomEvent("content:rendered"));
      })
      .catch(fail);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
