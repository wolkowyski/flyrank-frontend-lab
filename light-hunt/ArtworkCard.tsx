import type { Artwork } from "./model";

type ArtworkCardProps = {
  artwork: Artwork;
  saved: boolean;
  onToggleSave: (artwork: Artwork) => void;
};

export function ArtworkCard({ artwork, saved, onToggleSave }: ArtworkCardProps) {
  const { title, artist, date, technique, image, width, height, url } = artwork;
  return (
    <figure className="work" data-saved={saved}>
      <div className="work-light" aria-hidden="true" />
      {/* width and height reserve the space, so the wall does not jump while images load. */}
      <img src={image} width={width} height={height} loading="lazy" alt={`${title}, ${artist}`} />
      <figcaption className="label">
        <cite className="label-title">{title}</cite>
        <span className="label-artist">{artist}</span>
        {date && <span className="label-meta">{date}</span>}
        {technique && <span className="label-meta">{technique}</span>}
        <span className="label-actions">
          {url && (
            <a href={url} target="_blank" rel="noreferrer">
              View at the museum<span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          )}
          <button type="button" aria-label={`Save ${title}`} aria-pressed={saved} onClick={() => onToggleSave(artwork)}>
            {/* The check shows the saved state without changing the button's name. */}
            {saved && <span aria-hidden="true">✓ </span>}
            Save
          </button>
        </span>
      </figcaption>
    </figure>
  );
}
