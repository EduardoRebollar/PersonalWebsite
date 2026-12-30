// Concept-map evaluator. Replaces concept_map.py POST
// /api/concept_map/<era_order>/evaluate. Returns a structured JSON grade
// using the AI SDK's generateObject() so the client never has to parse
// hand-written JSON. Schema mirrors ollama_service.py:CONCEPT_MAP_EVAL_PROMPT.

import { generateObject } from 'ai';
import { z } from 'zod';

import { countEdges, summarizeGraphForEval } from '@/lib/laHistory/graphSummary';
import { MAP_LIMITS } from '@/lib/laHistory/limits';
import { EVALUATOR_MODEL, evaluationTokens, logAiError } from '@/lib/laHistory/llm';
import { buildConceptMapEvalPrompt } from '@/lib/laHistory/prompts';
import { EraOrder, MAX_BYTES, MapGraph } from '@/lib/laHistory/requests';
import { rateLimit } from '@/lib/server/rateLimit';
import { readJson } from '@/lib/server/request';
import type { ConceptMapEvaluation } from '@/types/laHistory';

export const maxDuration = 120;

const MIN_EDGES_TO_SUBMIT = 3;

const BodySchema = z.object({
  eraOrder: EraOrder,
  graph: MapGraph,
});

const EvaluationSchema = z.object({
  edgeFeedback: z
    .array(
      z.object({
        source: z.string().describe('source node label'),
        target: z.string().describe('target node label'),
        label: z.string().describe('edge label as the student wrote it'),
        quality: z.enum(['strong', 'partial', 'needs_probing']),
        comment: z
          .string()
          .describe(
            'One affirming observation followed by one probing question.',
          ),
      }),
    )
    .describe('One entry per edge in the student map.'),
  overallComment: z
    .string()
    .describe(
      '2-3 sentences: specific strengths, one reflective gap, broader arc.',
    ),
  followUpQuestion: z
    .string()
    .describe(
      "One specific question about THIS student's map that extends thinking.",
    ),
  synthesisScore: z
    .number()
    .int()
    .min(0)
    .max(100)
    .describe('0-100 score for how cohesively the edges argue a position.'),
});

export async function POST(req: Request) {
  const body = await readJson(req, MAX_BYTES.map);
  if (!body.ok) return body.response;
  const parsed = BodySchema.safeParse(body.data);
  if (!parsed.success) {
    // The game shows this message. Its own maps only fail here by being too big.
    return Response.json(
      {
        error: 'invalid',
        message: `This map is too big to grade. Keep it to ${MAP_LIMITS.nodes} places and ${MAP_LIMITS.edges} connections.`,
      },
      { status: 400 },
    );
  }

  const { eraOrder, graph } = parsed.data;
  const edges = countEdges(graph);
  if (edges < MIN_EDGES_TO_SUBMIT) {
    return Response.json(
      {
        error: 'min_edges',
        message: `Add at least ${MIN_EDGES_TO_SUBMIT} edges before submitting.`,
      },
      { status: 400 },
    );
  }

  const limited = rateLimit(req, 'evaluate');
  if (limited) return limited;

  const prompt = buildConceptMapEvalPrompt({
    eraOrder,
    graphSummary: summarizeGraphForEval(graph),
  });

  try {
    const { object } = await generateObject({
      model: EVALUATOR_MODEL,
      schema: EvaluationSchema,
      prompt,
      temperature: 0.3,
      maxOutputTokens: evaluationTokens(edges),
    });

    const evaluation: Omit<ConceptMapEvaluation, 'pointsAwarded' | 'evaluatedAt'> = {
      edgeFeedback: object.edgeFeedback.map((e) => ({
        edgeLabel: `${e.source} → ${e.target}${e.label ? ` (${e.label})` : ''}`,
        rating: e.quality === 'needs_probing' ? 'weak' : e.quality,
        feedback: e.comment,
      })),
      overallComment: object.overallComment,
      followUpQuestion: object.followUpQuestion,
      synthesisScore: object.synthesisScore,
    };

    return Response.json({ evaluation });
  } catch (err) {
    logAiError('concept-map/evaluate', err);
    return Response.json(
      { error: 'evaluator_failed', message: 'The evaluator couldn’t grade your map. Try again.' },
      { status: 502 },
    );
  }
}
