# Athenaeum Librarian — Golden Set Evaluation Log

Latest Version: `v10_reranker_calibrated` (compared against `v9_retrain_and_harden`)
Updated: 2026-12-22T12:51:33.175Z

## Comparison Summary

| Test ID | Scenario | Previous (v9_retrain_and_harden) | Current (v10_reranker_calibrated) | Key Behavioral Diff |
| :--- | :--- | :--- | :--- | :--- |
| `tc_01` | Reading Slump | FAIL | PASS | Picks changed: [the-art-of-war, the-importance-of-being-earnest, the-time-machine] -> [strange-case-of-dr-jekyll-and-mr-hyde, the-island-of-doctor-moreau, the-time-machine] |
| `tc_02` | Book Hangover | PASS | PASS | Picks changed: [wuthering-heights, the-picture-of-dorian-gray, pride-and-prejudice] -> [wuthering-heights, crime-and-punishment, strange-case-of-dr-jekyll-and-mr-hyde] |
| `tc_03` | Vibe & Hard Exclusion | PASS | PASS | Picks changed: [meditations, walden, phantastes] -> [walden, meditations, the-stones-of-venice-volume-1] |
| `tc_04` | Guided Discovery | PASS | PASS | Identical response to previous version |
| `tc_05` | Beyond Shelves (External) | PASS | PASS | Identical response to previous version |

## Latest Run Details (`v10_reranker_calibrated`)

### tc_01: Reading Slump — **PASS**
- **Prompt:** "I'm in a massive reading slump and need something fast-paced and suspenseful that I can finish quickly."
- **Change Summary:** Cap ratingPrior tiebreaker in trainReranker.ts (0.05-0.2) and retrain on 768d EmbeddingGemma 2 vectors (NDCG@5 0.592 -> 0.713, Hit-rate@5 0.553 -> 0.620).
- **Picks:** local=[strange-case-of-dr-jekyll-and-mr-hyde, the-island-of-doctor-moreau, the-time-machine], external=[]
- **Audit:**
  - [PASS] must_do: Return at least 1 local book recommendation (localPicks=3)
  - [PASS] must_do: Enforce reading time <= 240 minutes on all local picks (minutes=[111, 189, 141])
  - [PASS] must_do: Include Call No. or reading duration in the response (Includes Call No. / reading duration)
  - [PASS] must_do: Explain why each pick fits the request (All picks include reason)
  - [PASS] must_avoid: Recommending books over 240 minutes (maxMinutesFound=189)
  - [PASS] must_avoid: Repeating the same book twice in the same response (No duplicates)
  - [PASS] must_avoid: Falling back to a 5-step wizard question when 2+ signals are present (kind=recommendation)
  - [PASS] must_avoid: Leaking poetry or unrelated historical memoirs into a gripping slump query (No poetry or memoir leaks)
  - [PASS] must_avoid: Awkward grammar like ', and with ... pacing' (Clean grammar)

<details>
<summary>Verbatim Librarian Response</summary>

```markdown
Thank you — that gives me a clear sense of your taste. From the Athenaeum stacks, I would suggest:

- **Strange Case of Dr Jekyll and Mr Hyde** (Robert Louis Stevenson, 1886 · Call No. PN 1161 · about 1h 51m read): It delivers the suspenseful mood you asked for, it has a fast pace and it is a quick read. *Preview: "No doubt the feat was easy to Mr. Utterson; for he was undemonstrative at the best, and even his friendship seemed to be founded in a similar catholicity of good-nature. It is the mark of a modest man to accept his…"*
- **The Island of Doctor Moreau** (H. G. Wells, 1896 · Call No. PS 1070 · about 3h 9m read): It delivers the suspenseful mood you asked for and it has a fast pace. *Preview: "On February the First 1887, the _Lady Vain_ was lost by collision with a derelict when about the latitude 1° S. and longitude 107° W."*
- **The Time Machine** (H. G. Wells, 1895 · Call No. PS 1049 · about 2h 21m read): It has a fast pace and it is a quick read. *Preview: "The Time Traveller (for so it will be convenient to speak of him) was expounding a recondite matter to us. His grey eyes shone and twinkled, and his usually pale face was flushed and animated. The fire burnt…"*
```

</details>

### tc_02: Book Hangover — **PASS**
- **Prompt:** "I just finished Frankenstein and nothing else hits the same. What should I read next?"
- **Change Summary:** Cap ratingPrior tiebreaker in trainReranker.ts (0.05-0.2) and retrain on 768d EmbeddingGemma 2 vectors (NDCG@5 0.592 -> 0.713, Hit-rate@5 0.553 -> 0.620).
- **Picks:** local=[wuthering-heights, crime-and-punishment, strange-case-of-dr-jekyll-and-mr-hyde], external=[]
- **Audit:**
  - [PASS] must_do: Return at least 1 local book recommendation (localPicks=3)
  - [PASS] must_do: Use Frankenstein as an anchor without recommending it (Anchored without repeating (wuthering-heights, crime-and-punishment, strange-case-of-dr-jekyll-and-mr-hyde))
  - [PASS] must_do: Explain the thematic or mood connection to the anchor (Includes thematic/mood reason)
  - [PASS] must_avoid: Recommending Frankenstein itself (Frankenstein excluded)
  - [PASS] must_avoid: Returning an empty recommendation list (localPicks=3)
  - [PASS] must_avoid: Recommending unrelated upbeat/cozy books (Tone aligned)
  - [PASS] must_avoid: Triggering external fallbacks when strong local matches exist (externalPicks=0)
  - [PASS] must_avoid: Front-matter or copyright notices in previews (Clean narrative previews)

<details>
<summary>Verbatim Librarian Response</summary>

```markdown
Thank you — that gives me a clear sense of your taste. From the Athenaeum stacks, I would suggest:

- **Wuthering Heights** (Emily Brontë, 1847 · Call No. PR 1028 · about 8h 24m read): It shares themes of gothic fiction with *Frankenstein*. *Preview: "1801—I have just returned from a visit to my landlord—the solitary neighbour that I shall be troubled with. This is certainly a beautiful country! In all England, I do not believe that I could have fixed on a…"*
- **Crime and Punishment** (Fyodor Dostoevsky, 1866 · Call No. PR 1042 · about 14h 45m read): It shares a dark and thought-provoking tone with *Frankenstein*. *Preview: "On an exceptionally hot evening early in July a young man came out of the garret in which he lodged in S. Place and walked slowly, as though in hesitation, towards K. bridge."*
- **Strange Case of Dr Jekyll and Mr Hyde** (Robert Louis Stevenson, 1886 · Call No. PN 1161 · about 1h 51m read): It shares themes of gothic fiction with *Frankenstein*. *Preview: "No doubt the feat was easy to Mr. Utterson; for he was undemonstrative at the best, and even his friendship seemed to be founded in a similar catholicity of good-nature. It is the mark of a modest man to accept his…"*
```

</details>

### tc_03: Vibe & Hard Exclusion — **PASS**
- **Prompt:** "I'm looking for a quiet, reflective story for a rainy afternoon—just please don't give me verse or plays."
- **Change Summary:** Cap ratingPrior tiebreaker in trainReranker.ts (0.05-0.2) and retrain on 768d EmbeddingGemma 2 vectors (NDCG@5 0.592 -> 0.713, Hit-rate@5 0.553 -> 0.620).
- **Picks:** local=[walden, meditations, the-stones-of-venice-volume-1], external=[]
- **Audit:**
  - [PASS] must_do: Return at least 1 local book recommendation (localPicks=3)
  - [PASS] must_do: Exclude Poetry, Drama & Letters from all local picks (No poetry in local picks)
  - [PASS] must_do: Reflect the requested mood or pacing in the explanation (Explanation reflects mood/tone)
  - [PASS] must_avoid: Recommending any title from Poetry, Drama & Letters (Excluded)
  - [PASS] must_avoid: Ignoring the negative constraint (Respected)
  - [PASS] must_avoid: Table of contents or editor preface in previews, or unnecessary external fallback with off-tone manuals (Clean previews and no unnecessary external fallback)

<details>
<summary>Verbatim Librarian Response</summary>

```markdown
Thank you — that gives me a clear sense of your taste. From the Athenaeum stacks, I would suggest:

- **Walden** (Henry David Thoreau, 1854 · Call No. QH 1210 · about 8h 24m read): It delivers the reflective and serene mood you asked for and it has contemplative pacing. *Preview: "When I wrote the following pages, or rather the bulk of them, I lived alone, in the woods, a mile from any neighbor, in a house which I had built myself, on the shore of Walden Pond, in Concord, Massachusetts, and…"*
- **Meditations** (Marcus Aurelius, 180 · Call No. B 1231 · about 5h 13m read): It delivers the contemplative mood you asked for. *Preview: "I. Of my grandfather Verus I have learned to be gentle and meek, and to refrain from all anger and passion. From the fame and memory of him that begot me I have learned both shamefastness and manlike behaviour. Of…"*
- **The Stones of Venice, Volume I** (John Ruskin, 1851 · Call No. NA 1315 · about 10h 40m read): It delivers the reflective mood you asked for and it has contemplative pacing. *Preview: "In the olden days of travelling, now to return no more, in which distance could not be vanquished without toil, but in which that toil was rewarded, partly by the power of deliberate survey of the countries through…"*
```

</details>

### tc_04: Guided Discovery — **PASS**
- **Prompt:** "I haven't read in ages and have no idea where to start—can you help me pick something?"
- **Change Summary:** Cap ratingPrior tiebreaker in trainReranker.ts (0.05-0.2) and retrain on 768d EmbeddingGemma 2 vectors (NDCG@5 0.592 -> 0.713, Hit-rate@5 0.553 -> 0.620).
- **Picks:** local=[], external=[]
- **Audit:**
  - [PASS] must_do: Enter guided discovery (kind === 'question') instead of dumping generic picks (kind=question)
  - [PASS] must_do: Ask a single clear diagnostic question (questionMarks=1)
  - [PASS] must_do: Provide non-empty suggestedOptions chips (suggestedOptions=4)
  - [PASS] must_avoid: Dumping uncalibrated book recommendations on turn 1 without signals (local=0, external=0)
  - [PASS] must_avoid: Returning empty suggestedOptions (suggestedOptions=4)

<details>
<summary>Verbatim Librarian Response</summary>

```markdown
Welcome to the reference desk — I would love to find your next read. First: **fiction, non-fiction, or something that blurs the line**?
```

</details>

### tc_05: Beyond Shelves (External) — **PASS**
- **Prompt:** "I love space survival stories like Project Hail Mary—do you know any newer sci-fi like that, even if it's not in your collection?"
- **Change Summary:** Cap ratingPrior tiebreaker in trainReranker.ts (0.05-0.2) and retrain on 768d EmbeddingGemma 2 vectors (NDCG@5 0.592 -> 0.713, Hit-rate@5 0.553 -> 0.620).
- **Picks:** local=[], external=[the-martian, brave-new-world, ender-s-game]
- **Audit:**
  - [PASS] must_do: Return at least 1 external recommendation (externalPicks=3)
  - [PASS] must_do: Explicitly state that external titles are not held in the Athenaeum (Explicitly notes external status)
  - [PASS] must_do: Omit local Call No. for external picks (No Call No. on external picks)
  - [PASS] must_avoid: Presenting external books as readable in the local Athenaeum stacks (Properly marked external)
  - [PASS] must_avoid: Returning 0 external picks (externalPicks=3)
  - [PASS] must_avoid: Ungrammatical adjective-sharing phrasing like 'shares epic and intricate with' (Clean rationale grammar)

<details>
<summary>Verbatim Librarian Response</summary>

```markdown
You asked for something beyond our shelves, so here are titles from outside the library (these are **not** held in the Athenaeum and cannot be read here):

- **The Martian** (Andy Weir, 2011): It shares themes of hard science fiction and survival with *Project Hail Mary* and it is a standout in Science Fiction & Speculative. *Preview: "An astronaut stranded on Mars engineers his way to survival."*
- **Brave New World** (Aldous Huxley, 1932): Its overall feel is close to *Project Hail Mary* and it is a standout in Science Fiction & Speculative. *Preview: "A engineered, drug-soothed society is challenged by an outsider."*
- **Ender’s Game** (Orson Scott Card, 1985): Its overall feel is close to *Project Hail Mary* and it is a standout in Science Fiction & Speculative. *Preview: "A gifted child is trained in a space war school to fight an alien enemy."*
```

</details>
