(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const opening = document.querySelector(".hero");
  const openingFrame = opening.querySelector(".hero-frame");
  const orb = opening.querySelector(".orb");
  const orbImage = orb.querySelector("img");
  function lightOrb() {
    if (!reduceMotion.matches && window.scrollY < 16) orb.classList.add("is-lit");
  }
  if (orbImage.complete && orbImage.naturalWidth) lightOrb();
  else orbImage.addEventListener("load", lightOrb, { once: true });
  const header = document.querySelector(".masthead");
  const progressBar = header.querySelector(".scroll-progress");
  const navigation = [...header.querySelectorAll(".nav a")];
  const destinations = navigation.map(link => document.querySelector(link.hash));
  let openingStart = 0;
  let travel = 1;
  let pageTravel = 1;
  let sectionOffsets = [];
  let lastOpening = -1;
  let selectedSection = -1;

  function drawOpening() {
    const y = Math.max(0, window.scrollY);
    const fraction = reduceMotion.matches ? 0 : Math.max(0, Math.min(1, (y - openingStart) / travel));
    if (fraction !== lastOpening) {
      lastOpening = fraction;
      const dissolve = Math.max(0, Math.min(1, (fraction - .07) / .85));
      const blend = dissolve * dissolve * (3 - 2 * dissolve);
      opening.style.setProperty("--orb-scale", (1 + fraction * .22).toFixed(4));
      opening.style.setProperty("--orb-opacity", (1 - blend).toFixed(4));
      opening.style.setProperty("--phone-alpha", blend.toFixed(4));
      opening.style.setProperty("--phone-scale", (.67 + .33 * fraction).toFixed(4));
      opening.style.setProperty("--phone-tilt", (24 * (1 - fraction) - 5).toFixed(2) + "deg");
      opening.style.setProperty("--card-y", (-fraction * 22).toFixed(2) + "px");
    }
    progressBar.style.transform = "scaleX(" + (reduceMotion.matches ? 0 : Math.min(1, y / pageTravel)) + ")";
    let section = 0;
    sectionOffsets.forEach((offset, i) => { if (y >= offset) section = i; });
    if (section !== selectedSection) {
      selectedSection = section;
      navigation.forEach((link, i) => {
        if (i === section) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
  }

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
    drawOpening();
    if (!offsets.length) return;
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
    if (!frame) frame = requestAnimationFrame(paint);
  }

  function measure() {
    const fits = openingFrame.offsetHeight <= window.innerHeight - header.offsetHeight + 2;
    travel = Math.max(1, Math.round(window.innerHeight * (fits ? .7 : .48)));
    opening.style.setProperty("--travel", travel + "px");
    opening.classList.toggle("is-pinned", fits && !reduceMotion.matches);
    openingStart = opening.getBoundingClientRect().top + window.scrollY - header.offsetHeight;
    pageTravel = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    sectionOffsets = destinations.map(el => Math.min(pageTravel, window.scrollY + el.getBoundingClientRect().top - header.offsetHeight - 16));
    offsets = journey.classList.contains("is-guided")
      ? chapters.map(chapter => window.scrollY + chapter.getBoundingClientRect().top)
      : [];
    lastOpening = -1;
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
    measure();
  }

  window.addEventListener("scroll", queuePaint, { passive: true });
  window.addEventListener("resize", measure);
  window.addEventListener("pageshow", measure);
  wideScreen.addEventListener("change", syncLayout);
  reduceMotion.addEventListener("change", syncLayout);
  document.fonts?.ready.then(measure);
  syncLayout();
})();
