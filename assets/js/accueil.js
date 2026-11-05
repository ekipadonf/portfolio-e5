// Animations de la page d'accueil (GSAP + ScrollTrigger + SplitText).
(() => {
  const marqueeTrack = document.querySelector(".marquee .track");
  // Le bandeau contient deux fois la même liste pour boucler sans coupure
  marqueeTrack.innerHTML += marqueeTrack.innerHTML;

  const steps = document.querySelector(".steps");

  if (!site.ok) return;

  const mm = gsap.matchMedia();

  // ---- Accueil : les lettres du nom montent une à une ----
  const lines = gsap.utils.toArray(".hero h1 .l");
  const split = SplitText.create(lines, { type: "chars", charsClass: "c" });
  gsap.set(lines, { visibility: "visible" });
  const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
  intro
    .from(split.chars, { yPercent: 70, opacity: 0, rotate: 6, duration: 1.3, stagger: 0.04 })
    .fromTo(".hero .under", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1 }, "-=0.8");

  // En descendant, les deux lignes du nom s'écartent
  gsap.to(".hero .l1", { xPercent: -14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero .l2", { xPercent: 14, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

  // ---- Bandeau : vitesse de base, accélérée et orientée par le défilement ----
  let x = 0, boost = 0, dir = 1;
  const setX = gsap.quickSetter(marqueeTrack, "x", "px");
  ScrollTrigger.create({
    onUpdate: (self) => {
      dir = self.direction;
      boost = Math.min(Math.abs(self.getVelocity()) / 120, 18);
    },
  });
  gsap.ticker.add((time, delta) => {
    const half = marqueeTrack.scrollWidth / 2;
    boost *= 0.94;
    x -= (0.6 + boost) * dir * (delta / 16.7);
    if (x <= -half) x += half;
    if (x > 0) x -= half;
    setX(x);
  });

  // ---- Grandes phrases qui s'éclairent mot à mot ----
  gsap.utils.toArray(".reveal-words").forEach((el) => {
    const words = SplitText.create(el, { type: "words" }).words;
    gsap.fromTo(words, { opacity: 0.18 }, {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: el, start: "top 85%", end: "bottom 45%", scrub: true },
    });
  });

  // ---- Étapes de la veille : la barre se remplit, les étapes s'allument ----
  const stepItems = steps.querySelectorAll("li");
  steps.classList.add("live");
  ScrollTrigger.create({
    trigger: steps, start: "top 80%", end: "top 35%", scrub: true,
    onUpdate: (self) => {
      steps.style.setProperty("--p", self.progress.toFixed(3));
      stepItems.forEach((li, i) => li.classList.toggle("on", self.progress >= (i + 0.5) / stepItems.length || self.progress === 1));
    },
  });

  // ---- Projets : défilement horizontal, seulement sur grand écran ----
  mm.add("(min-width: 861px)", () => {
    const section = document.querySelector(".hscroll");
    const track = section.querySelector(".track");
    const panels = gsap.utils.toArray(".panel", track);
    const now = section.querySelector(".now");
    const distance = () => Math.max(0, track.scrollWidth - innerWidth);

    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: () => `+=${distance()}`,
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true,
        onUpdate: () => {
          let best = 0, bestD = Infinity;
          panels.forEach((p, i) => {
            const b = p.getBoundingClientRect();
            const d = Math.abs(b.left + b.width / 2 - innerWidth / 2);
            if (d < bestD) { bestD = d; best = i; }
          });
          now.textContent = best + 1;
        },
      },
    });

    // Au clavier : un lien de projet qui reçoit le focus est ramené à l'écran
    const onFocus = (e) => {
      const i = panels.findIndex((p) => p.contains(e.target));
      if (i < 0) return;
      const st = tween.scrollTrigger;
      const y = st.start + (st.end - st.start) * (panels.length > 1 ? i / (panels.length - 1) : 0);
      if (site.lenis) site.lenis.scrollTo(y, { immediate: true });
      else window.scrollTo(0, y);
    };
    track.addEventListener("focusin", onFocus);
    return () => track.removeEventListener("focusin", onFocus);
  });

  // ---- Bouton CV attiré par la souris ----
  mm.add("(hover: hover)", () => {
    const magnet = document.querySelector(".magnet");
    const toX = gsap.quickTo(magnet, "x", { duration: 0.5, ease: "power3.out" });
    const toY = gsap.quickTo(magnet, "y", { duration: 0.5, ease: "power3.out" });
    const move = (e) => {
      const r = magnet.getBoundingClientRect();
      toX((e.clientX - (r.left + r.width / 2)) * 0.35);
      toY((e.clientY - (r.top + r.height / 2)) * 0.35);
    };
    const leave = () => gsap.to(magnet, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, 0.4)" });
    magnet.addEventListener("mousemove", move);
    magnet.addEventListener("mouseleave", leave);
    return () => { magnet.removeEventListener("mousemove", move); magnet.removeEventListener("mouseleave", leave); };
  });

  // Les images et la police changent les hauteurs : on recalcule une fois tout chargé
  addEventListener("load", () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
