import type { ReactNode } from 'react';
import { allQuestions, questions, results, roomAnchor, tests } from '@/content/data/interactivity/caseStudy';
import { ConfidenceDoor } from './ConfidenceDoor';
import { Hallways } from './Hallways';
import { RoomHead } from './RoomHead';
import { Wall } from './Wall';

type QuestionWallProps = {
  correct: { static: number; interactive: number };
  label: string;
  children: ReactNode;
};

/** Two rooms sharing one wall. Equal counts of correct answers would put it in the middle, which is where it starts from. */
function QuestionWall({ correct, label, children }: QuestionWallProps) {
  return (
    <li>
      <Wall
        at={(correct.static / (correct.static + correct.interactive)) * 100}
        from={50}
        label={label}
        value={results.byQuestion.value(correct)}
        className="bp-wall--question"
        static={<b>{correct.static}</b>}
        interactive={<b>{correct.interactive}</b>}
      />
      <p>{children}</p>
    </li>
  );
}

/** 5. Results: the three hypothesis tests, accuracy by question, and time. */
export function Results() {
  const { byQuestion } = results;
  return (
    <section id={roomAnchor('results')} className="bp-room bp-results" aria-labelledby="bp-results">
      <RoomHead id="bp-results" layout="centered" heading={results.heading} text={results.text} />
      <div className="bp-doors">
        {tests.map((test) => (
          <ConfidenceDoor key={test.name} test={test} />
        ))}
      </div>
      <div className="bp-by-question">
        <div className="bp-sub">
          <h3>{byQuestion.heading}</h3>
          <p>{byQuestion.text}</p>
        </div>
        <ul className="bp-questions">
          <QuestionWall correct={allQuestions} label={byQuestion.all.label}>
            <b>{byQuestion.all.lead}</b> {byQuestion.all.text}
          </QuestionWall>
          {questions.map((q, i) => (
            <QuestionWall key={q.name} correct={q} label={byQuestion.label(i + 1, q.name)}>
              <b>{byQuestion.lead(i + 1)}</b> {q.name}
            </QuestionWall>
          ))}
        </ul>
      </div>
      <Hallways />
    </section>
  );
}
