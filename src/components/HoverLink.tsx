interface Props {
  label: string;
}

/**
 * Per-character roll: each letter gets its own stacked top/bottom copy (see
 * .chr-hover / .ch-wrap / .ch-top / .ch-bot in global.css) and a `--i` index
 * that staggers its transition-delay, so the whole label cascades on hover
 * instead of flipping as one flat block. Letters are grouped by word so a long
 * label can wrap between words (see .chr-wraps) and never inside one.
 */
export default function HoverLink({ label }: Props) {
  let i = 0;
  return (
    <span className="chr-hover">
      <span className="chr-chars" aria-hidden="true">
        {label.split(' ').map((word, w) => {
          const chars = [...word].map((ch) => {
            const n = i++;
            return (
              <span key={n} className="ch-wrap" style={{ '--i': n } as React.CSSProperties}>
                <span className="ch-top">{ch}</span>
                <span className="ch-bot">{ch}</span>
              </span>
            );
          });
          i++; // the space keeps its beat in the cascade
          return (
            <span key={w} className="ch-word">
              {chars}
            </span>
          );
        })}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
