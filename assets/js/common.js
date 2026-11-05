// Code commun à toutes les pages : défilement doux, navigation, apparition des blocs.
// Les animations ne tournent que si GSAP est chargé et que l'utilisateur n'a pas demandé moins d'animations.
const site = (() => {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ok = !still && window.gsap && window.ScrollTrigger;

  if (!ok) root.classList.remove("anim");

  // ---- Thème clair / sombre ----
  // Le thème est déjà posé dans le <head> (choix mémorisé, sinon réglage de l'appareil).
  const toggle = document.querySelector(".theme-toggle");
  const syncToggle = () => toggle?.setAttribute("aria-pressed", root.dataset.theme === "dark");
  const applyTheme = (theme, save) => {
    const swap = () => {
      root.dataset.theme = theme;
      syncToggle();
      document.dispatchEvent(new Event("themechange"));
    };
    if (save) { try { localStorage.setItem("theme", theme); } catch (e) {} }
    // Fondu entre les deux thèmes quand le navigateur le permet
    if (document.startViewTransition && !still) {
      root.classList.add("theme-switching");
      document.startViewTransition(swap).finished.finally(() => root.classList.remove("theme-switching"));
    } else swap();
  };
  syncToggle();
  toggle?.addEventListener("click", () => applyTheme(root.dataset.theme === "dark" ? "light" : "dark", true));
  // Sans choix mémorisé, on suit le réglage de l'appareil s'il change
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    let saved = null;
    try { saved = localStorage.getItem("theme"); } catch (err) {}
    if (!saved) applyTheme(e.matches ? "dark" : "light", false);
  });

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  let lenis = null;
  if (ok) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);

    // Lenis fait le défilement doux, GSAP lui donne le rythme
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.1 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // Blocs : apparition en cascade quand ils arrivent à l'écran
    gsap.set(".block", { opacity: 0, y: 28 });
    ScrollTrigger.batch(".block", {
      start: "top 88%",
      once: true,
      onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, overwrite: true }),
    });
  }

  // Liens vers une ancre de la page : défilement doux et focus déplacé pour le clavier
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#" || id === "#top" ? document.body : document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const behavior = still ? "auto" : "smooth";
      if (lenis) lenis.scrollTo(target === document.body ? 0 : target, { duration: 1.4 });
      else if (target === document.body) window.scrollTo({ top: 0, behavior });
      else target.scrollIntoView({ behavior });
      if (target !== document.body) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
      history.replaceState(null, "", id);
    });
  });

  // Navigation : fond flouté après le haut de page, cachée en descendant, visible en remontant
  const nav = document.querySelector(".top");
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    const dy = y - lastY;
    lastY = y;
    nav.classList.toggle("solid", y > 40);
    if (dy > 4 && y > innerHeight * 0.6) nav.classList.add("hidden");
    else if (dy < -4 || y < innerHeight * 0.6) nav.classList.remove("hidden");
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Lien de la section en cours mis en avant dans la navigation
  const links = [...document.querySelectorAll('.top ul a[href^="#"]')];
  const sections = links.map((l) => document.querySelector(l.getAttribute("href"))).filter(Boolean);
  if (sections.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        links.forEach((l) => {
          if (l.getAttribute("href") === `#${e.target.id}`) l.setAttribute("aria-current", "true");
          else l.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => io.observe(s));
  }

  if (ok) addEventListener("load", () => ScrollTrigger.refresh());

  return { ok, still, lenis };
})();
