'use client';

import { useState } from 'react';
import { lineChart, rightAnswer } from '@/content/data/interactivity/caseStudy';
import { answerChoices, type AnswerChoice } from '@/content/data/interactivity/studyCharts';

/**
 * The study's question 6, with its six answers. `filtered` says whether only
 * the two countries it asks about are showing, because the hint depends on it.
 */
export function ChartQuestion({ filtered }: { filtered: boolean }) {
  const { question, unanswered, right, wrong } = lineChart;
  const [answer, setAnswer] = useState<AnswerChoice | null>(null);

  const hint = { lead: wrong.lead, text: filtered ? wrong.filtered : wrong.unfiltered };
  const verdict = answer === rightAnswer ? right : hint;

  return (
    <div className="bp-ask">
      <p id="bp-question">{question}</p>
      <div role="group" aria-labelledby="bp-question">
        {answerChoices.map((choice) => (
          <button
            key={choice}
            type="button"
            className="bp-tog"
            aria-pressed={answer === choice}
            onClick={() => setAnswer(choice)}
          >
            {choice}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {answer === null ? (
          unanswered
        ) : (
          <>
            <strong>{verdict.lead}</strong> {verdict.text}
          </>
        )}
      </p>
    </div>
  );
}
