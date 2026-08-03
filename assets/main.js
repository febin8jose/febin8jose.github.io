/* Febin Jose — portfolio interactions */
(function () {
  "use strict";

  /* --- Mobile nav toggle --- */
  var toggle = document.querySelector(".nav__toggle");
  var links = document.querySelector(".nav__links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* --- Header shadow on scroll --- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* --- Reveal on scroll ---
     Runs on load and again after render.js injects content, so elements
     created from the JSON files animate in too. */
  var io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px" });
  }

  function watchReveals() {
    var items = document.querySelectorAll(".reveal:not(.is-watched)");
    var i = 0;
    items.forEach(function (element) {
      element.classList.add("is-watched");
      if (!io) {
        element.classList.add("is-visible");
        return;
      }
      element.style.transitionDelay = (Math.min(i, 6) * 55) + "ms";
      io.observe(element);
      i += 1;
    });
  }

  watchReveals();
  document.addEventListener("content:rendered", watchReveals);

  /* --- Footer year --- */
  var years = document.querySelectorAll("[data-year]");
  var now = String(new Date().getFullYear());
  years.forEach(function (n) { n.textContent = now; });
})();
