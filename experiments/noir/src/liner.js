// Keep the real player and its controls for playback. Until then the cover
// uses the performance's own still, with the billing outside the photograph.
export function setupLiner(edition, beforePlay) {
  document.querySelector("main").dataset.liner = edition;
  const player = document.querySelector(".live__clip iframe");
  const video = new URL(player.src);
  const id = video.pathname.split("/").pop();
  const poster = document.createElement("button");
  poster.className = "performance";
  poster.type = "button";
  poster.setAttribute("aria-label", "Play live clip of Soir Noir");
  poster.innerHTML = `
    <img alt="" loading="lazy">
    <span>
      <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <path d="M16 12.5v15L28 20z" fill="currentColor"/>
      </svg>
      Play clip
    </span>`;
  const image = poster.querySelector("img");
  image.addEventListener("error", () => poster.replaceWith(player), { once: true });
  image.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  player.replaceWith(poster);
  poster.addEventListener("click", () => {
    beforePlay();
    video.searchParams.set("autoplay", "1");
    video.searchParams.set("playsinline", "1");
    player.loading = "eager";
    player.src = video.href;
    poster.replaceWith(player);
    player.focus({ preventScroll: true });
  });
}
