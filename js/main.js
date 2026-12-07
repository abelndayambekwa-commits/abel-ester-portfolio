/* Abel Ester Portfolio - interactions
   1. Mobile menu   2. Active menu link   3. Reveal on scroll   4. Photo viewer */

document.addEventListener("DOMContentLoaded", function () {
  /* ---------- 1. Mobile menu ---------- */
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");

  function closeMenu() {
    links.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
  }

  toggle.addEventListener("click", function () {
    var open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });

  links.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", closeMenu);
  });

  /* ---------- 2. Highlight the menu link of the section on screen ---------- */
  var navMap = {};
  links.querySelectorAll('a[href^="#"]').forEach(function (a) {
    navMap[a.getAttribute("href").slice(1)] = a;
  });

  if ("IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        Object.keys(navMap).forEach(function (id) {
          navMap[id].classList.toggle("active", id === entry.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    Object.keys(navMap).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) sectionObserver.observe(el);
    });

    /* ---------- 3. Fade elements in as they scroll into view ---------- */
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    document.querySelectorAll(".reveal").forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) {
      el.classList.add("visible");
    });
  }

  /* ---------- 4. Photo viewer ---------- */
  var box = document.getElementById("lightbox");
  var boxImg = document.getElementById("lightboxImg");
  var boxCaption = document.getElementById("lightboxCaption");

  if (box && typeof box.showModal === "function") {
    document.querySelectorAll(".story-media img, .card-media img").forEach(function (img) {
      img.setAttribute("tabindex", "0");
      function open() {
        boxImg.src = img.currentSrc || img.src;
        boxImg.alt = img.alt;
        boxCaption.textContent = img.alt;
        box.showModal();
      }
      img.addEventListener("click", open);
      img.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });

    document.getElementById("lightboxClose").addEventListener("click", function () {
      box.close();
    });

    // Click outside the photo closes the viewer
    box.addEventListener("click", function (e) {
      if (e.target === box) box.close();
    });
  }
});
