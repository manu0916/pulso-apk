(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  if ("IntersectionObserver" in window && "animate" in Element.prototype) {
    const seen = new WeakSet();
    const animations = new Set();
    const reveals = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        const firstSample = !seen.has(target);
        seen.add(target);
        if (!isIntersecting) continue;

        reveals.unobserve(target);
        if (firstSample || reduceMotion.matches || target.matches(":focus-within")) continue;

        const animation = target.animate(
          [{ opacity: 0.78, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
          { duration: 440, easing: "cubic-bezier(.2,.75,.25,1)" },
        );
        animations.add(animation);
        animation.onfinish = animation.oncancel = () => animations.delete(animation);
      }
    }, { threshold: 0.12 });

    document.querySelectorAll("[data-scroll-reveal]").forEach((element) => reveals.observe(element));
    reduceMotion.addEventListener("change", () => {
      if (reduceMotion.matches) animations.forEach((animation) => animation.cancel());
    });
  }

  const wideScreen = matchMedia("(min-width: 62rem) and (min-height: 43rem)");
  const journey = document.querySelector(".journey");
  const stage = journey.querySelector(".stage");
  const device = stage.querySelector(".stage-device");
  const caption = stage.querySelector(".stage-caption span");
  const steps = Array.from(stage.querySelectorAll(".stage-steps i"));
  const chapters = Array.from(journey.querySelectorAll(".chapter"));
  const names = chapters.map((chapter) => chapter.querySelector("h3").textContent);
  let offsets = [];
  let current = -1;
  let frame = 0;

  function paint() {
    frame = 0;
    const readingLine = window.scrollY + window.innerHeight * 0.52;
    let index = 0;
    while (index + 1 < offsets.length && offsets[index + 1] <= readingLine) index++;
    if (index === current) return;

    current = index;
    chapters.forEach((chapter, position) => {
      const active = position === index;
      chapter.classList.toggle("is-current", active);
      device.children[position].classList.toggle("is-current", active);
      steps[position].classList.toggle("is-current", active);
    });
    caption.textContent = names[index];
  }

  function queuePaint() {
    if (offsets.length && !frame) frame = requestAnimationFrame(paint);
  }

  function measure() {
    if (!journey.classList.contains("is-guided")) return;
    offsets = chapters.map((chapter) => window.scrollY + chapter.getBoundingClientRect().top);
    queuePaint();
  }

  function syncLayout() {
    const guided = wideScreen.matches && !reduceMotion.matches;

    if (guided && !device.children.length) {
      for (const chapter of chapters) {
        const image = chapter.querySelector("img").cloneNode();
        image.alt = "";
        device.append(image);
      }
    }

    journey.classList.toggle("is-guided", guided);
    if (guided) {
      measure();
    } else {
      offsets = [];
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  window.addEventListener("scroll", queuePaint, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("pageshow", measure);
  wideScreen.addEventListener("change", syncLayout);
  reduceMotion.addEventListener("change", syncLayout);
  document.fonts?.ready.then(measure);
  syncLayout();
})();
