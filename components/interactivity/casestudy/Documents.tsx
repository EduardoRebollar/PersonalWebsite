import { documents } from '@/content/data/interactivity/caseStudy';
import { newTab } from './newTab';

/** What's drawn on each document's page. */
const SHEETS: Record<(typeof documents)[number]['id'], string> = {
  paper: 'M22 34H70M22 46H70M22 58H70M22 70H54',
  poster: 'M20 30H72V44H20ZM20 52H42V86H20ZM50 52H72M50 62H72M50 72H72M50 82H64',
  repo: 'M36 46L22 60L36 74M56 46L70 60L56 74',
  proposal: 'M22 34H58M22 50L28 56L38 44M46 51H70M22 72L28 78L38 66M46 73H70',
  miniProject: 'M24 82V60M38 82V46M52 82V66M66 82V38M18 86H74',
  ethics: 'M46 32L68 40V58Q68 76 46 88Q24 76 24 58V40ZM36 60L44 68L58 50',
};

/** The project's six documents, each a page with a folded corner. */
export function Documents() {
  return (
    <ul className="bp-docs">
      {documents.map((doc) => (
        <li key={doc.id}>
          <a href={doc.href} {...newTab}>
            <svg viewBox="0 0 92 108" aria-hidden="true">
              <path className="bp-doc-page" d="M4 4H66L88 26V104H4Z" />
              <path d="M66 4V26H88" />
              <path d={SHEETS[doc.id]} />
            </svg>
            <b>{doc.title}</b> <span>{doc.kind}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
