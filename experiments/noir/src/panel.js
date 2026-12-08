import GUI from "three/addons/libs/lil-gui.module.min.js";
import { CHOICES, DEFAULT_STYLE } from "./style.js";

// A small panel for trying out looks. `style` is changed in place; `apply` shows and saves the result.
export function openPanel(style, apply, startingStyle = DEFAULT_STYLE) {
  const gui = new GUI({ title: "Style", width: 280 });
  gui.domElement.classList.add("style-panel");

  const light = gui.addFolder("Light");
  light.add(style, "pattern", CHOICES.pattern).name("Shines through");
  light.add(style, "slats", 2, 40, 1).name("Slats / panes");
  light.add(style, "patternAngle", -1.6, 1.6, 0.01).name("Angle");
  light.add(style, "softness", 0, 12, 0.5).name("Soft edges");
  light.add(style, "rain", 0, 1, 0.01).name("Rain on glass");
  light.add(style, "showers").name("Passing showers");
  light.add(style, "palm", 0, 1, 0.01).name("Palm shadow");
  light.add(style, "reflection", 0, 1, 0.01).name("Lacquer reflection");
  light.addColor(style, "lightColor").name("Colour");
  light.add(style, "lightIntensity", 0, 14, 0.1).name("Brightness");
  light.add(style, "spread", 0.12, 0.9, 0.01).name("Pool size");
  light.add(style, "ambient", 0, 1.2, 0.01).name("Fill in shadows");
  light.add(style, "drift").name("Slow drift");

  const air = gui.addFolder("Atmosphere");
  air.add(style, "haze", 0, 4, 0.05).name("Haze");
  air.add(style, "dust").name("Dust");

  const film = gui.addFolder("Film");
  film.add(style, "grain", 0, 0.3, 0.005).name("Grain");
  film.add(style, "grainSize", 0.5, 4, 0.1).name("Grain size");
  film.add(style, "grainSpeed", 0, 24, 1).name("Grain speed");
  film.add(style, "vignette", 0, 1, 0.01).name("Dark corners");
  film.add(style, "halation", 0, 1, 0.01).name("Highlight glow");
  film.add(style, "softFocus", 0, 2, 0.05).name("Soft focus");
  film.add(style, "aperture", 0, 1, 0.01).name("Aperture");
  film.add(style, "focusOffset", -12, 12, 0.1).name("Focus near / far").listen();
  film.add(style, "flicker", 0, 1, 0.01).name("Lamp flicker");
  film.add(style, "weave", 0, 1, 0.01).name("Gate weave");
  film.add(style, "handheld", 0, 1, 0.01).name("Handheld camera");
  film.add(style, "frameRate", CHOICES.frameRate).name("Frame rate");

  const keys = gui.addFolder("Keys");
  keys.add(style, "keys", CHOICES.keys).name("Material");
  keys.add(style, "render", CHOICES.render).name("Drawn as");
  keys.add(style, "keyTravel", 0.3, 2.5, 0.05).name("Key travel");

  const shot = gui.addFolder("Opening shot");
  shot.add(style, "camera", CHOICES.camera).name("Camera");

  const action = gui.addFolder("Hammers and strings");
  action.add(style, "action").name("Show");
  action.add(style, "actionOverPage").name("Keep while scrolling");

  gui.add(
    {
      copy() {
        navigator.clipboard?.writeText(JSON.stringify(style, null, 2));
        console.log("Style settings:\n" + JSON.stringify(style, null, 2));
      },
    },
    "copy"
  ).name("Copy settings");
  gui.add(
    {
      reset() {
        Object.assign(style, startingStyle);
        gui.controllersRecursive().forEach((controller) => controller.updateDisplay());
        apply();
      },
    },
    "reset"
  ).name("Back to default");

  gui.onChange(apply);
  if (window.innerWidth < 720) gui.close();
  return gui;
}
