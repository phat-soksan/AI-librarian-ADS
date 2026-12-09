import { GoogleGenAI } from '@google/genai';
import { ALL_DOCS } from './docs';
import type { Pick } from './explain';

const ALL_KNOWN_TITLES = ALL_DOCS.map((d) => d.title.toLowerCase());

/**
 * Validates that a RAG-rewritten explanation does not mention any book title from
 * our catalog/external list outside the selected `allowedPicks`.
 */
export function validateRagExplanation(
  text: string,
  allowedPicks: Pick[]
): boolean {
  if (!text || text.trim().length < 20) return false;
  const allowedTitles = new Set(allowedPicks.map((p) => p.title.toLowerCase()));
  const lower = text.toLowerCase();
  for (const title of ALL_KNOWN_TITLES) {
    if (allowedTitles.has(title)) continue;
    // Only flag titles of length >= 6 to avoid false positives on common words like "Walden" if used in prose?
    // Actually check word-boundary match for any known title not in allowedPicks
    const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
      return false;
    }
  }
  return true;
}

/**
 * Optional constrained RAG explainer (off by default, enabled via CLARA_RAG_EXPLANATIONS=1).
 * Never selects or swaps books; only rewrites the explanation for the already-selected picks.
 */
export async function maybeRewriteWithRag(
  userMessage: string,
  templateReply: string,
  localPicks: Pick[],
  externalPicks: Pick[]
): Promise<string> {
  if (process.env.CLARA_RAG_EXPLANATIONS !== '1') return templateReply;
  const apiKey = process.env.GEMINI_API_KEY;
  const allPicks = [...localPicks, ...externalPicks];
  if (!apiKey || allPicks.length === 0) return templateReply;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const recordsText = allPicks
      .map(
        (p) =>
          `- Title: "${p.title}" | Author: ${p.author} (${p.year}) | Collection: ${p.collection} | ${
            p.external ? 'EXTERNAL (not in Athenaeum)' : `Local Call No. ${p.callNumber}`
          } | Match reason: ${p.reason}`
      )
      .join('\n');

    const prompt = [
      'You are Clara Vance, Head Reference Librarian at the Athenaeum Digital Library.',
      'Rewrite the recommendation note below with scholarly warmth in 90-180 words.',
      'STRICT RULES:',
      '1. You MUST ONLY mention the exact books listed in SELECTED RECORDS below. Do NOT invent, add, or substitute any other book title.',
      '2. Clearly note if any pick is EXTERNAL (not held in the Athenaeum).',
      '',
      `Patron request: "${userMessage}"`,
      '',
      'SELECTED RECORDS:',
      recordsText,
    ].join('\n');

    const res = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    const candidate = res.text?.trim() ?? '';
    if (validateRagExplanation(candidate, allPicks)) {
      return candidate;
    }
    console.warn('[ragExplain] Validator rejected Gemini explanation; falling back to local template.');
    return templateReply;
  } catch {
    return templateReply;
  }
}
