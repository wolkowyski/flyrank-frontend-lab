/* The recordings of the index: big files, so each one downloads only when someone presses play. */
const FILMS = import.meta.glob<string>("../docs/img/{hunt,designer,playground,buttons,bench,hero}.webp", {
  query: "?url",
  import: "default",
  eager: true,
});

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-recording]")) {
  let film: HTMLImageElement | null = null;
  button.addEventListener("click", () => {
    const playing = button.getAttribute("aria-pressed") === "true";
    button.setAttribute("aria-pressed", String(!playing));
    if (playing) {
      film?.remove();
      return;
    }
    // A new image each time, so the recording starts from the beginning.
    film = document.createElement("img");
    film.className = "preview-film";
    film.alt = "";
    film.src = FILMS[`../docs/img/${button.dataset.recording}.webp`]!;
    button.parentElement!.querySelector("a")!.append(film);
  });
}
