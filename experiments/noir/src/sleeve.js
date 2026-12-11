// The two photographic inks are independent of the spot colour on the type.
// A lower curve opens up the dark reflections. Silver has a harder black.
export const SLEEVES = {
  cyan:   { dark: "#031315", light: "#62dbff", curve: 0.81, title: "#bfef32" },
  coral:  { dark: "#100708", light: "#ff7461", curve: 0.93, role: "#ace0f6" },
  brass:  { dark: "#101209", light: "#ffdf50", curve: 0.88, role: "#ff9149" },
  orchid: { dark: "#230917", light: "#fa59a2", curve: 0.76, surname: "#ffb866" },
  silver: { dark: "#050505", light: "#fffdf6", curve: 1.14, surname: "#ff3157" },
  palm: null,
};

export function sleeveChoice(params) {
  const requested = params.get("ink");
  const ink = Object.hasOwn(SLEEVES, requested) ? requested : "silver";
  const type = params.get("type");
  return {
    ink,
    white: type === "white" || (ink === "silver" && type !== "accent"),
  };
}

export function setupSleeve(hero, stage, params) {
  const choice = sleeveChoice(params);
  function show() {
    const palette = SLEEVES[choice.ink];
    stage.setPrint(palette);
    hero.toggleAttribute("data-print", !!palette);
    const type = choice.white ? null : palette;
    hero.style.setProperty("--shadow-ink", palette?.dark ?? "");
    hero.style.setProperty("--title-ink", type?.title ?? "");
    hero.style.setProperty("--surname-ink", type?.surname ?? "");
    hero.style.setProperty("--role-ink", type?.role ?? "");
  }
  show();
  if (!params.has("compare")) return;

  // The proof strip is only for comparing studies. Leave it off the clean URLs.
  const strip = document.createElement("div");
  strip.className = "proofs";
  strip.innerHTML = `
    <output aria-live="polite"></output>
    <div role="radiogroup" aria-label="Sleeve ink"></div>
    <label><input type="checkbox">White type</label>`;
  const name = strip.querySelector("output");
  const white = strip.querySelector("input");
  white.checked = choice.white;
  const swatches = strip.querySelector('[role="radiogroup"]');
  for (const [ink, palette] of Object.entries(SLEEVES)) {
    const swatch = document.createElement("input");
    swatch.type = "radio";
    swatch.name = "ink";
    swatch.value = ink;
    swatch.checked = ink === choice.ink;
    swatch.title = ink[0].toUpperCase() + ink.slice(1);
    swatch.setAttribute("aria-label", swatch.title);
    swatch.style.setProperty("--swatch", palette?.light ?? "linear-gradient(135deg, #14181f 50%, #d5cbb9 50%)");
    swatches.append(swatch);
  }
  function sync() {
    const selected = swatches.querySelector(":checked");
    choice.ink = selected.value;
    name.textContent = selected.title;
    white.disabled = choice.ink === "palm";
    white.checked = !white.disabled && choice.white;
  }
  sync();
  strip.addEventListener("change", (event) => {
    if (event.target === white) choice.white = white.checked;
    sync();
    show();
    const url = new URL(location.href);
    url.searchParams.set("ink", choice.ink);
    url.searchParams.set("type", choice.white ? "white" : "accent");
    history.replaceState(null, "", url);
  });
  hero.append(strip);
}
