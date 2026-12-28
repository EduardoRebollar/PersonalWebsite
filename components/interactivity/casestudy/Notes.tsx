import { limitations, miniProject } from '@/content/data/interactivity/caseStudy';
import { Reserve } from './Reserve';

/** Limitations beside the earlier mini-project, in one frame. */
export function Notes() {
  return (
    <div className="bp-notes">
      <section>
        <h3>{limitations.heading}</h3>
        <p>{limitations.text}</p>
        <ul className="bp-limits">
          {limitations.items.map((item) => (
            <li key={item.id}>
              <Reserve h={130} />
              <b>{item.title}</b>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{miniProject.heading}</h3>
        <p>{miniProject.text}</p>
        <p className="bp-sr">{miniProject.drawingLabel}</p>
        <Reserve h={164.4} />
        <ul className="bp-findings">
          {miniProject.findings.map((finding) => (
            <li key={finding.lead}>
              <b>{finding.lead}</b> {finding.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
