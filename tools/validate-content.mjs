// Content sanity checker. Run after editing anything in /data:
//   node tools/validate-content.mjs
// Checks structure only — OSCOLA accuracy is always a human job,
// verified against the Quick Guide.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const problems = [];

function problem(where, message) {
  problems.push(`${where}: ${message}`);
}

function checkRich(where, text) {
  if (typeof text !== 'string') return;
  const stars = (text.match(/\*/g) ?? []).length;
  if (stars % 2 !== 0) problem(where, `unbalanced *italics* markers in: "${text}"`);
  if (/<[a-z/!]/i.test(text)) problem(where, `raw HTML is not allowed in content: "${text}"`);
}

// Footnote panel items are strings or { n, text }.
function checkFootnotes(where, notes) {
  for (const note of notes ?? []) {
    if (typeof note === 'string') {
      checkRich(where, note);
    } else {
      if (!note.text) problem(where, 'footnote object missing "text"');
      if (note.n !== undefined && !Number.isInteger(note.n)) {
        problem(where, `footnote "n" must be an integer, got "${note.n}"`);
      }
      checkRich(where, note.text);
    }
  }
}

async function loadJSON(rel) {
  const raw = await readFile(path.join(root, rel), 'utf8');
  return JSON.parse(raw);
}

const registry = await loadJSON('data/modules.json');

// ---------- registry ----------

for (const key of ['appTitle', 'tagline', 'guideUrl']) {
  if (!registry[key]) problem('modules.json', `missing "${key}"`);
}

const allModules = [registry.start];
for (const strand of registry.strands ?? []) {
  allModules.push(...(strand.modules ?? []), ...(strand.more?.modules ?? []));
}

const moduleIds = new Set();
for (const mod of allModules) {
  const where = `modules.json → ${mod.id ?? '?'}`;
  if (!mod.id) problem(where, 'module missing "id"');
  if (moduleIds.has(mod.id)) problem(where, `duplicate module id "${mod.id}"`);
  moduleIds.add(mod.id);
  if (!mod.title) problem(where, 'module missing "title"');
  if (!['ready', 'soon'].includes(mod.status)) {
    problem(where, `status must be "ready" or "soon", got "${mod.status}"`);
  }
  if (mod.status === 'ready' && !mod.dataFile) {
    problem(where, 'ready module needs a "dataFile"');
  }
}

// ---------- module content ----------

const questionIds = new Set();
const levelIds = new Set();

// Validate every module that has content, including "soon" seeds.
for (const mod of allModules.filter((m) => m.dataFile)) {
  let content;
  try {
    content = await loadJSON(mod.dataFile);
  } catch (err) {
    problem(mod.dataFile, `cannot load: ${err.message}`);
    continue;
  }

  if (content.id !== mod.id) {
    problem(mod.dataFile, `content id "${content.id}" does not match registry id "${mod.id}"`);
  }

  for (const level of content.levels ?? []) {
    const lWhere = `${mod.dataFile} → ${level.id ?? '?'}`;
    if (!level.id) problem(lWhere, 'level missing "id"');
    if (levelIds.has(level.id)) problem(lWhere, `duplicate level id "${level.id}"`);
    levelIds.add(level.id);
    if (!level.title) problem(lWhere, 'level missing "title"');
    if (!level.questions?.length) problem(lWhere, 'level has no questions');
    checkRich(lWhere, level.outro);

    for (const card of level.intro ?? []) {
      if (!card.body) problem(lWhere, 'intro card missing "body"');
      checkRich(lWhere, card.title);
      checkRich(lWhere, card.body);
      checkRich(lWhere, card.example);
      for (const item of card.list ?? []) checkRich(lWhere, item);
      for (const item of card.bullets ?? []) checkRich(lWhere, item);
      checkRich(lWhere, card.listLabels?.top);
      checkRich(lWhere, card.listLabels?.bottom);
      checkFootnotes(lWhere, card.footnotes);
    }

    for (const q of level.questions ?? []) {
      const where = `${lWhere} → ${q.id ?? '?'}`;
      if (!q.id) problem(where, 'question missing "id"');
      if (questionIds.has(q.id)) problem(where, `duplicate question id "${q.id}"`);
      questionIds.add(q.id);
      if (!q.prompt) problem(where, 'question missing "prompt"');
      if (!q.explain) problem(where, 'question missing "explain" feedback');
      if (!q.ruleRef?.label) problem(where, 'question missing "ruleRef.label" (Quick Guide section)');
      checkRich(where, q.prompt);
      checkRich(where, q.explain);
      checkRich(where, q.citation);

      if (q.teach) {
        if (!q.teach.body) problem(where, 'teach block missing "body"');
        checkRich(where, q.teach.title);
        checkRich(where, q.teach.body);
        checkRich(where, q.teach.example);
      }

      checkFootnotes(where, q.footnotes);
      if (q.layout !== undefined && q.layout !== 'vertical') {
        problem(where, `unknown layout "${q.layout}" (only "vertical" is supported)`);
      }

      switch (q.type) {
        case 'choice':
          checkOptions(where, q);
          break;
        case 'gapfill':
          checkOptions(where, q);
          if (!q.template?.includes('___')) {
            problem(where, 'gapfill template must contain "___"');
          }
          checkRich(where, q.template);
          break;
        case 'build':
          if (q.sections) {
            if (!Array.isArray(q.sections) || q.sections.length < 1) {
              problem(where, 'sectioned build needs at least one "section"');
            }
            for (const s of q.sections ?? []) {
              if (!s.heading) problem(where, 'build section missing "heading"');
              checkRich(where, s.heading);
              if (!Array.isArray(s.fragments) || s.fragments.length < 1) {
                problem(where, `build section "${s.heading}" needs "fragments"`);
              }
              for (const f of s.fragments ?? []) checkRich(where, f);
              for (const d of s.distractors ?? []) checkRich(where, d);
            }
          } else {
            if (!Array.isArray(q.fragments) || q.fragments.length < 2) {
              problem(where, 'build needs at least two "fragments"');
            }
            for (const f of q.fragments ?? []) checkRich(where, f);
            for (const d of q.distractors ?? []) checkRich(where, d);
          }
          checkRich(where, q.hint);
          for (const field of q.brief ?? []) {
            if (!field.label || !field.value) problem(where, 'brief rows need "label" and "value"');
          }
          break;
        case 'sort':
          if (!Array.isArray(q.buckets) || q.buckets.length < 2) {
            problem(where, 'sort needs at least two "buckets"');
          }
          if (!Array.isArray(q.items) || q.items.length === 0) {
            problem(where, 'sort needs "items"');
          }
          for (const item of q.items ?? []) {
            if (!item.text) problem(where, 'sort item missing "text"');
            checkRich(where, item.text);
            checkRich(where, item.explain);
            if (!q.buckets?.includes(item.bucket)) {
              problem(where, `sort item bucket "${item.bucket}" is not one of the buckets`);
            }
          }
          break;
        default:
          problem(where, `unknown question type "${q.type}"`);
      }
    }
  }
}

function checkOptions(where, q) {
  if (!Array.isArray(q.options) || q.options.length < 2) {
    problem(where, 'needs at least two "options"');
    return;
  }
  if (!Number.isInteger(q.correct) || q.correct < 0 || q.correct >= q.options.length) {
    problem(where, `"correct" index ${q.correct} is out of range`);
  }
  for (const opt of q.options) {
    if (!opt.text) problem(where, 'option missing "text"');
    checkRich(where, opt.text);
    checkRich(where, opt.explain);
  }
}

// ---------- final quiz ----------

if (registry.capstone) {
  const where = 'modules.json → capstone';
  if (!registry.capstone.title) problem(where, 'capstone missing "title"');
  if (!registry.capstone.certificateSubtitle) problem(where, 'capstone missing "certificateSubtitle"');
  if (!registry.capstone.dataFile) {
    problem(where, 'capstone missing "dataFile"');
  } else {
    try {
      const quiz = await loadJSON(registry.capstone.dataFile);
      const qWhere = registry.capstone.dataFile;
      if (!Number.isInteger(quiz.pick) || quiz.pick < 1) problem(qWhere, '"pick" must be a positive integer');
      if (!Number.isInteger(quiz.pass) || quiz.pass < 1 || quiz.pass > quiz.pick) {
        problem(qWhere, `"pass" (${quiz.pass}) must be between 1 and pick (${quiz.pick})`);
      }
      if (!Array.isArray(quiz.pool) || quiz.pool.length < quiz.pick) {
        problem(qWhere, `pool needs at least ${quiz.pick} question ids`);
      }
      for (const card of quiz.intro ?? []) {
        if (!card.body) problem(qWhere, 'quiz intro card missing "body"');
        checkRich(qWhere, card.title);
        checkRich(qWhere, card.body);
        for (const item of card.bullets ?? []) checkRich(qWhere, item);
      }
      for (const id of quiz.pool ?? []) {
        if (!questionIds.has(id)) problem(qWhere, `pool references unknown question id "${id}"`);
      }
      // Multi-point questions (sort, sectioned build) would break the
      // one-point-per-question pass mark, so the pool must not include them.
      const multiPointIds = new Set();
      for (const mod of allModules.filter((m) => m.dataFile && m.status === 'ready')) {
        const content = await loadJSON(mod.dataFile);
        for (const level of content.levels ?? []) {
          for (const q of level.questions ?? []) {
            if (q.type === 'sort' || (q.type === 'build' && q.sections)) multiPointIds.add(q.id);
          }
        }
      }
      for (const id of quiz.pool ?? []) {
        if (multiPointIds.has(id)) {
          problem(qWhere, `pool must not contain multi-point questions ("${id}")`);
        }
      }
    } catch (err) {
      problem(registry.capstone.dataFile, `cannot load: ${err.message}`);
    }
  }
}

// ---------- report ----------

if (problems.length) {
  console.error(`✗ ${problems.length} problem(s) found:\n`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
} else {
  console.log(
    `✓ Content OK: ${moduleIds.size} modules registered, ${levelIds.size} levels, ${questionIds.size} questions.`
  );
}
