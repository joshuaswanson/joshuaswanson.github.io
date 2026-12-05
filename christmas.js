(function () {
  if (document.documentElement.dataset.season !== "christmas") return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const stillMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function svg(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([name, value]) =>
      el.setAttribute(name, value),
    );
    return el;
  }

  function wearHat() {
    const portrait = document.querySelector(".portrait");
    if (!portrait) return;
    const hat = document.createElement("div");
    hat.className = "xmas-hat";
    hat.setAttribute("aria-hidden", "true");
    portrait.after(hat);
  }

  function hangLights() {
    const banner = document.querySelector(".masthead-banner");
    if (!banner) return;

    const COLOUR_COUNT = 5;
    const SPAN = 150;
    const SAG = 18;
    const BULBS_PER_SPAN = 4;

    const lights = document.createElement("div");
    lights.className = "xmas-lights";
    lights.setAttribute("aria-hidden", "true");
    banner.append(lights);

    function string() {
      const width = banner.clientWidth;
      const spans = Math.max(2, Math.round(width / SPAN));
      const span = width / spans;

      let d = "M0 3";
      for (let i = 0; i < spans; i++) {
        d += ` Q${(i + 0.5) * span} ${3 + SAG * 2} ${(i + 1) * span} 3`;
      }
      const wire = svg("svg", { viewBox: `0 0 ${width} 48` });
      wire.append(svg("path", { d }));
      lights.replaceChildren(wire);

      let hung = 0;
      for (let i = 0; i < spans; i++) {
        for (let b = 0; b < BULBS_PER_SPAN; b++) {
          const t = (b + 0.5) / BULBS_PER_SPAN;
          const slope = (SAG * 4 * (1 - 2 * t)) / span;
          const turn = hung++ % COLOUR_COUNT;
          const bulb = document.createElement("i");
          bulb.className = "xmas-bulb";
          bulb.style.left = `${(i + t) * span}px`;
          bulb.style.top = `${SAG * 4 * t * (1 - t)}px`;
          bulb.style.setProperty("--frame", `${turn * 25}%`);
          bulb.style.setProperty("--turn", turn);
          bulb.style.setProperty("--lean", `${Math.atan(slope)}rad`);
          lights.append(bulb);
        }
      }
    }

    new ResizeObserver(string).observe(banner);
  }

  function pileSnow() {
    const footer = document.querySelector(".site-footer");
    if (!footer) return;
    const bank = document.createElement("div");
    bank.className = "xmas-snowbank";
    bank.setAttribute("aria-hidden", "true");
    footer.after(bank);
  }

  function letItSnow() {
    if (stillMotion.matches) return;

    const canvas = document.createElement("canvas");
    canvas.className = "xmas-snowfall";
    canvas.setAttribute("aria-hidden", "true");
    document.body.append(canvas);
    const ctx = canvas.getContext("2d");

    const flake = document.createElement("canvas");
    flake.width = flake.height = 16;
    const ink = flake.getContext("2d");
    const fade = ink.createRadialGradient(8, 8, 0, 8, 8, 8);
    fade.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    fade.addColorStop(0.5, "rgba(255, 255, 255, 0.95)");
    fade.addColorStop(1, "rgba(255, 255, 255, 0)");
    ink.fillStyle = fade;
    ink.fillRect(0, 0, 16, 16);

    let width = 0;
    let height = 0;
    let flakes = [];

    function scatter(f, anywhere) {
      f.size = 3 + Math.random() * 6;
      f.x = Math.random() * width;
      f.y = anywhere ? Math.random() * height : -f.size;
      f.fall = 14 + f.size * 6 + Math.random() * 12;
      f.sway = 6 + Math.random() * 14;
      f.phase = Math.random() * Math.PI * 2;
      return f;
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;

      const wanted = Math.min(110, Math.round((width * height) / 13000));
      flakes = flakes.slice(0, wanted);
      while (flakes.length < wanted) flakes.push(scatter({}, true));
    }

    let last = 0;
    let frame = 0;

    function fall(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, width, height);
      flakes.forEach((f) => {
        f.y += f.fall * dt;
        f.phase += dt;
        if (f.y > height + f.size) scatter(f, false);
        const x = f.x + Math.sin(f.phase) * f.sway;
        ctx.drawImage(flake, x, f.y, f.size, f.size);
      });
      frame = requestAnimationFrame(fall);
    }

    function wake() {
      cancelAnimationFrame(frame);
      if (document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(fall);
    }

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", wake);
    resize();
    wake();
  }

  wearHat();
  hangLights();
  pileSnow();
  letItSnow();
})();
