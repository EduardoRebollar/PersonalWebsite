import { entrance } from '@/content/data/interactivity/caseStudy';

/**
 * The title as drawn: two lines that each run from edge to edge, one box per
 * letter. Screen readers get the real <h1> in Entrance instead.
 */
export function TitleLetters() {
  return (
    <div className="bp-title" aria-hidden="true">
      {entrance.titleLines.map((line) => (
        <div key={line}>
          {line.split(' ').map((word) => (
            <span key={word}>
              {Array.from(word, (letter, i) => (
                <b key={i}>
                  <i>{letter}</i>
                </b>
              ))}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
