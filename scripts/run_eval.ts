import fs from 'node:fs';
import path from 'node:path';
import { getBookById } from '../src/data/catalog.ts';
import { initEngine, recommend, type EngineResult } from '../src/recommender/engine.ts';

interface AuditItem {
  rule: string;
  status: 'PASS' | 'FAIL';
  detail: string;
}

interface HistoryEntry {
  version: string;
  timestamp: string;
  change_summary: string;
  librarian_response: string;
  metadata: {
    kind: EngineResult['kind'];
    recommendedBookIds: string[];
    externalBookIds: string[];
    suggestedOptions: string[];
  };
  audit: {
    overall: 'PASS' | 'FAIL';
    must_do: AuditItem[];
    must_avoid: AuditItem[];
  };
  pass_fail_notes: string;
}

interface TestCase {
  id: string;
  scenario: string;
  prompt: string;
  gold_standard: {
    must_do: string[];
    must_avoid: string[];
    reference_titles: string[];
  };
  history: HistoryEntry[];
}

interface EvalSuite {
  schema_version: number;
  test_cases: TestCase[];
}

function parseArgs(argv: string[]): { version?: string; summary?: string } {
  const out: { version?: string; summary?: string } = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--version' && argv[i + 1]) {
      out.version = argv[++i];
    } else if (argv[i] === '--summary' && argv[i + 1]) {
      out.summary = argv[++i];
    }
  }
  return out;
}

function evaluateCase(tc: TestCase, res: EngineResult): {
  overall: 'PASS' | 'FAIL';
  must_do: AuditItem[];
  must_avoid: AuditItem[];
  notes: string;
} {
  const mustDo: AuditItem[] = [];
  const mustAvoid: AuditItem[] = [];
  const reply = res.reply;
  const localIds = res.localPicks.map((p) => p.id);
  const extIds = res.externalPicks.map((p) => p.id);

  const checkDo = (rule: string, ok: boolean, detail: string) => {
    mustDo.push({ rule, status: ok ? 'PASS' : 'FAIL', detail });
  };
  const checkAvoid = (rule: string, violated: boolean, detail: string) => {
    mustAvoid.push({ rule, status: violated ? 'FAIL' : 'PASS', detail });
  };

  if (tc.id === 'tc_01') {
    const mins = res.localPicks.map((p) => getBookById(p.id)?.readingMinutes ?? p.minutes ?? 0);
    const allUnder240 = mins.length > 0 && mins.every((m) => m > 0 && m <= 240);
    const hasMeta = /Call No\.|read\b/i.test(reply);
    const hasReasons = res.localPicks.every((p) => p.reason.trim().length > 10);
    const hasDupes = new Set(localIds).size !== localIds.length;
    const allPicks = [...res.localPicks, ...res.externalPicks];
    const leakedOffGenre = allPicks.filter(
      (p) =>
        p.collection === 'Poetry, Drama & Letters' ||
        p.collection === 'Biography, Memoir & Psychology' ||
        p.id === 'narrative-of-the-life-of-frederick-douglass' ||
        p.id === 'milk-and-honey'
    );

    checkDo(tc.gold_standard.must_do[0], res.localPicks.length >= 1, `localPicks=${res.localPicks.length}`);
    checkDo(tc.gold_standard.must_do[1], allUnder240, `minutes=[${mins.join(', ')}]`);
    checkDo(tc.gold_standard.must_do[2], hasMeta, hasMeta ? 'Includes Call No. / reading duration' : 'Missing Call No. / duration');
    checkDo(tc.gold_standard.must_do[3], hasReasons, hasReasons ? 'All picks include reason' : 'Missing reason on one or more picks');

    checkAvoid(tc.gold_standard.must_avoid[0], mins.some((m) => m > 240), `maxMinutesFound=${Math.max(0, ...mins)}`);
    checkAvoid(tc.gold_standard.must_avoid[1], hasDupes, hasDupes ? `Duplicate IDs in [${localIds.join(', ')}]` : 'No duplicates');
    checkAvoid(tc.gold_standard.must_avoid[2], res.kind === 'question', `kind=${res.kind}`);
    checkAvoid(
      tc.gold_standard.must_avoid[3],
      leakedOffGenre.length > 0,
      leakedOffGenre.length > 0
        ? `Leaked off-genre picks: [${leakedOffGenre.map((p) => `${p.id} (${p.collection})`).join(', ')}]`
        : 'No poetry or memoir leaks'
    );
    const badGrammar1 = /, and with \S+ pacing|fast-paced pacing/i.test(reply);
    checkAvoid(tc.gold_standard.must_avoid[4], badGrammar1, badGrammar1 ? 'Found ", and with ... pacing"' : 'Clean grammar');
  } else if (tc.id === 'tc_02') {
    const hasFrankenstein = localIds.includes('frankenstein') || extIds.includes('frankenstein');
    const hasReason = res.localPicks.some((p) => p.reason.trim().length > 10);
    const cozyOnly = res.localPicks.length > 0 && res.localPicks.every((p) => /cozy|whimsical/i.test(p.reason) && !/dark|gothic|frankenstein/i.test(p.reason));
    const unnecessaryExternal = res.localPicks.length >= 2 && res.externalPicks.length > 0;

    checkDo(tc.gold_standard.must_do[0], res.localPicks.length >= 1, `localPicks=${res.localPicks.length}`);
    checkDo(tc.gold_standard.must_do[1], !hasFrankenstein && res.localPicks.length >= 1, hasFrankenstein ? 'Recommended Frankenstein itself' : `Anchored without repeating (${localIds.join(', ')})`);
    checkDo(tc.gold_standard.must_do[2], hasReason, hasReason ? 'Includes thematic/mood reason' : 'Missing thematic/mood reason');

    checkAvoid(tc.gold_standard.must_avoid[0], hasFrankenstein, hasFrankenstein ? 'Frankenstein appeared in picks' : 'Frankenstein excluded');
    checkAvoid(tc.gold_standard.must_avoid[1], res.localPicks.length === 0, `localPicks=${res.localPicks.length}`);
    checkAvoid(tc.gold_standard.must_avoid[2], cozyOnly, cozyOnly ? 'Picks appear purely cozy/upbeat' : 'Tone aligned');
    checkAvoid(
      tc.gold_standard.must_avoid[3],
      unnecessaryExternal,
      unnecessaryExternal
        ? `External fallback triggered despite ${res.localPicks.length} local picks: [${extIds.join(', ')}]`
        : `externalPicks=${res.externalPicks.length}`
    );
    const frontMatter2 = /Preview: "([^"]*(Copyright,|A preface to the|Millennium Fulcrum|E-text prepared|Note from the original file|To the Public, for the indulgent ear)[^"]*)"/i.test(reply);
    checkAvoid(tc.gold_standard.must_avoid[4], frontMatter2, frontMatter2 ? 'Found front-matter/copyright in preview' : 'Clean narrative previews');
  } else if (tc.id === 'tc_03') {
    const hasPoetry = res.localPicks.some((p) => p.collection === 'Poetry, Drama & Letters');
    const hasMoodReason = res.localPicks.some((p) => /contemplative|melancholy|lyrical|mood|tone/i.test(p.reason));

    checkDo(tc.gold_standard.must_do[0], res.localPicks.length >= 1, `localPicks=${res.localPicks.length}`);
    checkDo(tc.gold_standard.must_do[1], !hasPoetry, hasPoetry ? 'Included Poetry, Drama & Letters' : 'No poetry in local picks');
    checkDo(tc.gold_standard.must_do[2], hasMoodReason, hasMoodReason ? 'Explanation reflects mood/tone' : 'Mood/tone missing from reason');

    checkAvoid(tc.gold_standard.must_avoid[0], hasPoetry, hasPoetry ? 'Poetry, Drama & Letters present' : 'Excluded');
    checkAvoid(tc.gold_standard.must_avoid[1], hasPoetry || res.localPicks.length === 0, hasPoetry ? 'Negative constraint ignored' : 'Respected');
    const badPreviewOrExt3 =
      /Preview: "([^"]*(The Forethought|I\.\s+.*II\.\s+|offering this new edition|My second reason is to pay|1228 1859|Volume III contains the index|html version|links to the)[^"]*)"/i.test(reply) ||
      (res.localPicks.length >= 2 && res.externalPicks.length > 0);
    checkAvoid(
      tc.gold_standard.must_avoid[2],
      badPreviewOrExt3,
      badPreviewOrExt3 ? `Front-matter preview or unnecessary external fallback (${extIds.join(', ')})` : 'Clean previews and no unnecessary external fallback'
    );
  } else if (tc.id === 'tc_04') {
    const isQuestion = res.kind === 'question';
    const hasSingleQuestion = (reply.match(/\?/g) ?? []).length === 1;
    const hasOptions = res.suggestedOptions.length > 0;
    const dumpedBooks = res.localPicks.length > 0 || res.externalPicks.length > 0;

    checkDo(tc.gold_standard.must_do[0], isQuestion, `kind=${res.kind}`);
    checkDo(tc.gold_standard.must_do[1], hasSingleQuestion, `questionMarks=${(reply.match(/\?/g) ?? []).length}`);
    checkDo(tc.gold_standard.must_do[2], hasOptions, `suggestedOptions=${res.suggestedOptions.length}`);

    checkAvoid(tc.gold_standard.must_avoid[0], dumpedBooks, `local=${res.localPicks.length}, external=${res.externalPicks.length}`);
    checkAvoid(tc.gold_standard.must_avoid[1], !hasOptions, `suggestedOptions=${res.suggestedOptions.length}`);
  } else if (tc.id === 'tc_05') {
    const hasExternal = res.externalPicks.length >= 1;
    const notesNotHeld = /not(\*\*)? held in the athenaeum|outside the library/i.test(reply);
    const extHasCallNo = res.externalPicks.some((p) => Boolean(p.callNumber));

    checkDo(tc.gold_standard.must_do[0], hasExternal, `externalPicks=${res.externalPicks.length}`);
    checkDo(tc.gold_standard.must_do[1], notesNotHeld, notesNotHeld ? 'Explicitly notes external status' : 'Missing external disclaimer');
    checkDo(tc.gold_standard.must_do[2], !extHasCallNo, extHasCallNo ? 'External pick has local Call No.' : 'No Call No. on external picks');

    checkAvoid(tc.gold_standard.must_avoid[0], !notesNotHeld || extHasCallNo, !notesNotHeld ? 'Missing external disclaimer' : 'Properly marked external');
    checkAvoid(tc.gold_standard.must_avoid[1], !hasExternal, `externalPicks=${res.externalPicks.length}`);
    const badAdj5 = /shares epic and intricate with/i.test(reply);
    checkAvoid(tc.gold_standard.must_avoid[2], badAdj5, badAdj5 ? 'Found ungrammatical adjective sharing' : 'Clean rationale grammar');
  }

  const allPassed = [...mustDo, ...mustAvoid].every((item) => item.status === 'PASS');
  const failedRules = [...mustDo, ...mustAvoid].filter((i) => i.status === 'FAIL').map((i) => i.rule);
  const notes = allPassed
    ? `All ${mustDo.length} must_do and ${mustAvoid.length} must_avoid checks passed.`
    : `Failed: ${failedRules.join('; ')}`;

  return {
    overall: allPassed ? 'PASS' : 'FAIL',
    must_do: mustDo,
    must_avoid: mustAvoid,
    notes,
  };
}

function summarizeDiff(prev: HistoryEntry | undefined, curr: HistoryEntry): string {
  if (!prev) return `Baseline (${curr.metadata.kind}; picks: ${[...curr.metadata.recommendedBookIds, ...curr.metadata.externalBookIds].join(', ') || 'none'})`;
  if (prev.librarian_response === curr.librarian_response) return 'Identical response to previous version';
  const prevIds = [...prev.metadata.recommendedBookIds, ...prev.metadata.externalBookIds].join(', ');
  const currIds = [...curr.metadata.recommendedBookIds, ...curr.metadata.externalBookIds].join(', ');
  if (prevIds !== currIds) return `Picks changed: [${prevIds || 'none'}] -> [${currIds || 'none'}]`;
  return 'Response phrasing/reasons updated (same picks)';
}

function renderEvalLog(suite: EvalSuite, latestVersion: string, prevVersion: string | null): string {
  const lines: string[] = [
    '# Athenaeum Librarian — Golden Set Evaluation Log',
    '',
    `Latest Version: \`${latestVersion}\`${prevVersion ? ` (compared against \`${prevVersion}\`)` : ''}`,
    `Updated: ${new Date().toISOString()}`,
    '',
    '## Comparison Summary',
    '',
    `| Test ID | Scenario | Previous (${prevVersion ?? 'N/A'}) | Current (${latestVersion}) | Key Behavioral Diff |`,
    '| :--- | :--- | :--- | :--- | :--- |',
  ];

  for (const tc of suite.test_cases) {
    const curr = tc.history[tc.history.length - 1];
    const prev = tc.history.length >= 2 ? tc.history[tc.history.length - 2] : undefined;
    const prevStatus = prev ? prev.audit.overall : 'N/A';
    const currStatus = curr ? curr.audit.overall : 'N/A';
    const diff = curr ? summarizeDiff(prev, curr) : 'No runs';
    lines.push(`| \`${tc.id}\` | ${tc.scenario} | ${prevStatus} | ${currStatus} | ${diff} |`);
  }

  lines.push('', `## Latest Run Details (\`${latestVersion}\`)`, '');
  for (const tc of suite.test_cases) {
    const curr = tc.history[tc.history.length - 1];
    if (!curr) continue;
    lines.push(`### ${tc.id}: ${tc.scenario} — **${curr.audit.overall}**`);
    lines.push(`- **Prompt:** "${tc.prompt}"`);
    lines.push(`- **Change Summary:** ${curr.change_summary}`);
    lines.push(`- **Picks:** local=[${curr.metadata.recommendedBookIds.join(', ')}], external=[${curr.metadata.externalBookIds.join(', ')}]`);
    lines.push('- **Audit:**');
    for (const item of curr.audit.must_do) {
      lines.push(`  - [${item.status}] must_do: ${item.rule} (${item.detail})`);
    }
    for (const item of curr.audit.must_avoid) {
      lines.push(`  - [${item.status}] must_avoid: ${item.rule} (${item.detail})`);
    }
    lines.push('', '<details>', '<summary>Verbatim Librarian Response</summary>', '', '```markdown', curr.librarian_response, '```', '', '</details>', '');
  }

  return lines.join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const evalPath = path.resolve(process.cwd(), 'tests/eval_librarian.json');
  const logPath = path.resolve(process.cwd(), 'EVAL_LOG.md');

  const raw = fs.readFileSync(evalPath, 'utf-8');
  const suite = JSON.parse(raw) as EvalSuite;

  const existingCount = suite.test_cases[0]?.history.length ?? 0;
  const version = args.version ?? (existingCount === 0 ? 'v0_baseline' : `v${existingCount}_eval`);
  const summary =
    args.summary ??
    (existingCount === 0
      ? 'Initial baseline snapshot of current local-hybrid librarian recommender.'
      : `Evaluation run ${version}`);

  for (const tc of suite.test_cases) {
    if (tc.history.some((h) => h.version === version)) {
      throw new Error(`Version "${version}" already exists in ${tc.id}. Pass a new --version tag to avoid overwriting.`);
    }
  }

  initEngine();
  const timestamp = new Date().toISOString();

  let regressions = 0;
  let identicalCount = 0;
  const prevVersion = existingCount > 0 ? suite.test_cases[0].history[existingCount - 1].version : null;

  console.log(`\nRunning Golden Set Evaluation (${version})...\n`);
  console.log(`| Test ID | Scenario | Previous (${prevVersion ?? 'N/A'}) | Current (${version}) | Key Behavioral Diff |`);
  console.log('| :--- | :--- | :--- | :--- | :--- |');

  for (const tc of suite.test_cases) {
    const res = await recommend({
      message: tc.prompt,
      history: [],
      limit: 3,
    });

    const audit = evaluateCase(tc, res);
    const entry: HistoryEntry = {
      version,
      timestamp,
      change_summary: summary,
      librarian_response: res.reply,
      metadata: {
        kind: res.kind,
        recommendedBookIds: res.localPicks.map((p) => p.id),
        externalBookIds: res.externalPicks.map((p) => p.id),
        suggestedOptions: res.suggestedOptions,
      },
      audit: {
        overall: audit.overall,
        must_do: audit.must_do,
        must_avoid: audit.must_avoid,
      },
      pass_fail_notes: audit.notes,
    };

    const prev = tc.history[tc.history.length - 1];
    if (prev && prev.audit.overall === 'PASS' && entry.audit.overall === 'FAIL') {
      regressions++;
    }
    if (prev && prev.librarian_response === entry.librarian_response) {
      identicalCount++;
    }

    tc.history.push(entry);

    const prevStatus = prev ? prev.audit.overall : 'N/A';
    const diff = summarizeDiff(prev, entry);
    console.log(`| \`${tc.id}\` | ${tc.scenario} | ${prevStatus} | ${entry.audit.overall} | ${diff} |`);
  }

  fs.writeFileSync(evalPath, JSON.stringify(suite, null, 2) + '\n', 'utf-8');
  fs.writeFileSync(logPath, renderEvalLog(suite, version, prevVersion), 'utf-8');

  console.log(`\nSaved ${version} to tests/eval_librarian.json and updated EVAL_LOG.md.`);
  if (regressions > 0) {
    console.error(`\n[REGRESSION GATE] ${regressions} test case(s) flipped from PASS to FAIL!`);
    process.exitCode = 1;
  } else if (prevVersion && identicalCount === suite.test_cases.length) {
    console.warn(`\n[ZERO DIFF] Outputs were identical across all ${suite.test_cases.length} cases.`);
  } else {
    console.log('\n[REGRESSION GATE] Clean — 0 regressions.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
