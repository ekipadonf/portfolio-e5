// Page projet : agrandissement des captures et apparition du titre.
(() => {
  const box = document.querySelector(".lightbox");
  const big = box.querySelector("img");
  let opener = null;

  document.querySelectorAll(".figure button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const img = btn.querySelector("img");
      big.src = img.src;
      big.alt = img.alt;
      opener = btn;
      box.showModal();
      site.lenis?.stop();
    });
  });

  // Fermeture : bouton, clic à côté de l'image, ou touche Échap (gérée par <dialog>)
  box.querySelector(".close").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => { site.lenis?.start(); opener?.focus(); });

  if (!site.ok) return;
  gsap.from(".project-hero > *", { y: 30, opacity: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, delay: 0.1 });
})();
