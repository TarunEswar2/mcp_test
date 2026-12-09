---
name: paper-search
description: Builds ready-to-run Google Scholar and Scopus searches (keywords, synonyms, formatted queries, links) for a topic the learner wants papers on. Use when they ask how to search for papers or want search queries.
argument-hint: "<topic> [years, e.g. 2018-2026] [focus, e.g. review or methods]"
---

Build search strategies the learner will run by hand in Google Scholar and
Scopus. Don't search or fetch anything yourself, and don't name specific
papers: you haven't seen any results, so anything you list could be wrong.

Topic and options: $ARGUMENTS

If no topic was given, ask for one in a single line and stop. If no years
are given, use the last 10 years and say so.

## Output (use these headings, keep it tight)

### 1. Concepts
A small table: each core concept, its synonyms and spelling variants, and
terms to exclude (words that pull in unrelated fields).

### 2. Google Scholar
- **Main query**, plus a clickable link:
  `https://scholar.google.com/scholar?q=<url-encoded query>&as_ylo=<start year>`
  (add `&as_yhi=<end year>` if there's an end year).
- One line per operator used. Scholar supports: `"exact phrase"`, `OR`
  (capitals), `-word` to exclude, `allintitle:`, `author:"name"`,
  `source:"journal"`. Scholar has no wildcards and treats spaces as AND;
  parentheses are unreliable, so keep queries flat.
- **Narrow version** (for example with `allintitle:`) and **broad version**.

### 3. Scopus (Advanced search)
- **Main query** in a code block, for example:
  `TITLE-ABS-KEY(("concept a*" OR "synonym") AND ("concept b" OR "synonym")) AND PUBYEAR > 2015 AND PUBYEAR < 2027 AND (LIMIT-TO(DOCTYPE, "ar") OR LIMIT-TO(DOCTYPE, "re"))`
- One line per part: field codes (`TITLE-ABS-KEY`, `TITLE`, `KEY`,
  `AUTHKEY`, `SRCTITLE`), `*` wildcard, quotes, `AND`/`OR`/`AND NOT`,
  proximity (`W/n` = within n words, `PRE/n` = in order), `PUBYEAR`,
  `DOCTYPE` (`ar` article, `cp` conference paper, `re` review), `LANGUAGE`.
- **Narrow version** (for example move the main concept to `TITLE(...)` or
  use `W/3`) and **broad version** (drop a concept or add synonyms).

### 4. Running the search
3-5 bullets: sort by "Cited by" and by newest, read review articles first,
check the abstract before opening, follow "Cited by" and the reference
list of the best paper, and in Scopus use Export > CSV (citation, abstract
and keywords) if they want a summary later. Remind them that Scopus needs
their institution's login.

### 5. If results are off
- Too many: narrow version, add a field or year limit.
- Too few: broad version, more synonyms, remove the doc-type limit.
- Wrong field: add exclusion terms or a subject limit (Scopus `SUBJAREA`,
  e.g. `SUBJAREA(COMP)`).
