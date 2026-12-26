#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { createProcessor } from '@mdx-js/mdx';

const root = process.cwd();
const write = process.argv.includes('--write');
const docs = path.join(root, 'docs');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.mdx') ? [path.join(dir, e.name)] : []);
const files = walk(docs).sort();
const exercises = new Map();
const quizzes = new Map();
const parser = createProcessor({ format: 'mdx' });
const attr = (node, name) => {
  const value = node.attributes.find((a) => a.type === 'mdxJsxAttribute' && a.name === name)?.value;
  if (typeof value === 'string') return value;
  const expression = value?.data?.estree?.body?.[0]?.expression;
  return expression?.type === 'Literal' ? expression.value : undefined;
};
for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  // Fenced examples document JSX too; only rendered components are progress records.
  const body = source.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, (m) => ' '.repeat(m.length));
  for (const match of body.matchAll(/<(Quiz|ExerciseValidator)\b[\s\S]*?\/>/g)) {
    const node = parser.parse(match[0]).children[0];
    const id = attr(node, match[1] === 'Quiz' ? 'id' : 'exerciseId');
    if (typeof id !== 'string') throw new Error(`${file}: progress component needs a literal ID`);
    const target = match[1] === 'Quiz' ? quizzes : exercises;
    if (target.has(id)) throw new Error(`Duplicate rendered ${match[1]} ID: ${id}`);
    const relative = path.relative(docs, file).replaceAll(path.sep, '/');
    const headings = [...body.slice(0, match.index).matchAll(/^#{2,4}\s+(.+)$/gm)];
    const exerciseHeading = [...headings].reverse().find((heading) => /^Exercise(?:\s|:)/i.test(heading[1]));
    const title = ((match[1] === 'ExerciseValidator' ? exerciseHeading?.[1] : undefined) ?? headings.at(-1)?.[1] ?? id).replace(/\s*\{#[^}]+\}/, '').replace(/[⭐]+/g, '').trim();
    target.set(id, { id, title, chapter: relative.split('/')[0], topic: path.basename(file, '.mdx'), docPath: `/${relative.replace(/\.mdx$/, '')}`, expectedAnswer: attr(node, 'expectedAnswer') });
  }
}
const registryFile = path.join(root, 'src/exercises/registry.json');
const registry = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
const existing = new Map(registry.exercises.map((e) => [e.id, e]));
// Keep curated registry order and metadata; append newly discovered checkers.
const orderedExerciseIds = [...existing.keys()].filter((id) => exercises.has(id));
orderedExerciseIds.push(...[...exercises.keys()].filter((id) => !existing.has(id)));
const desired = orderedExerciseIds.map((id) => {
  const e = exercises.get(id);
  const previous = existing.get(e.id);
  if (typeof e.expectedAnswer !== 'string') throw new Error(`${e.id}: expectedAnswer must be a literal string`);
  if (previous) return { ...previous, title: previous.title === 'Verify Your Answer' ? e.title : previous.title, expectedAnswer: e.expectedAnswer };
  return { ...e, difficulty: 1, hints: ['Follow the exercise instructions and print the exact ANSWER line.'], reviewLinks: [{ label: 'Review this lesson', href: e.docPath }] };
});
const quizGroups = {};
for (const q of quizzes.values()) (quizGroups[q.chapter] ??= []).push(q.id);
const indexFile = path.join(root, 'src/exercises/index.ts');
const index = fs.readFileSync(indexFile, 'utf8');
const nextIndex = index.replace(/const quizzesByChapter: Record<string, string\[\]> = \{[\s\S]*?\n\};/, `const quizzesByChapter: Record<string, string[]> = ${JSON.stringify(quizGroups, null, 2)};`);
const counts = { docsPages: files.length, quizzes: quizzes.size, exercises: exercises.size, protocolLessons: files.filter((f) => path.relative(docs, f).startsWith(`rive${path.sep}protocols${path.sep}`)).length, apiPages: files.filter((f) => path.relative(docs, f).startsWith(`api${path.sep}`)).length };
const countsFile = path.join(root, 'src/exercises/content-counts.json');
const desiredRegistry = { ...registry, exercises: desired };
const countSurfaces = [
  ['README.md', (text) => text.replace(/\d+ docs and reference pages/g, `${counts.docsPages} docs and reference pages`).replace(/\d+ (?:hands-on coding|answer-checker) exercises/g, `${counts.exercises} answer-checker exercises`).replace(/\d+ quizzes/g, `${counts.quizzes} quizzes`).replace(/\d+ Rive protocol lessons/g, `${counts.protocolLessons} Rive protocol lessons`)],
  ['landing/public/llms.txt', (text) => text
    .replace(/\d+ docs and reference pages/g, `${counts.docsPages} docs and reference pages`)
    .replace(/\d+ answer-checker exercises/g, `${counts.exercises} answer-checker exercises`)
    .replace(/\d+ interactive quizzes/g, `${counts.quizzes} interactive quizzes`)
    .replace(/\d+ Rive protocol lessons/g, `${counts.protocolLessons} Rive protocol lessons`)
    .replace(/\d+ API reference pages/g, `${counts.apiPages} API reference pages`)],
  ['docs/intro.mdx', (text) => text.replace(/(Total docs pages \| )\d+/, `$1${counts.docsPages}`).replace(/(Interactive quizzes \| )\d+/, `$1${counts.quizzes}`).replace(/(Exercise sections \| )\d+/, `$1${counts.exercises}`).replace(/(Rive protocol lessons \| )\d+/, `$1${counts.protocolLessons}`).replace(/(API reference pages \| )\d+/, `$1${counts.apiPages}`)],
].map(([file, transform]) => { const name = path.join(root, file); const original = fs.readFileSync(name, 'utf8'); return { name, original, next: transform(original) }; });
const countsText = JSON.stringify(counts, null, 2) + '\n';
if (write) {
  for (const item of countSurfaces) fs.writeFileSync(item.name, item.next);
  fs.writeFileSync(registryFile, JSON.stringify(desiredRegistry, null, 2) + '\n');
  fs.writeFileSync(indexFile, nextIndex);
  fs.writeFileSync(countsFile, countsText);
  fs.mkdirSync(path.join(root, 'landing/data'), { recursive: true });
  fs.writeFileSync(path.join(root, 'landing/data/course-counts.json'), countsText);
} else {
  for (const item of countSurfaces) if (item.original !== item.next) throw new Error(`Stale count summary: ${item.name}`);
  if (JSON.stringify(registry.exercises) !== JSON.stringify(desired)) throw new Error('Exercise registry differs from rendered MDX IDs/answers; run check:content:update and review the diff.');
  if (index !== nextIndex) throw new Error('Quiz progress registry differs from rendered MDX IDs.');
  if (!fs.existsSync(countsFile) || fs.readFileSync(countsFile, 'utf8') !== countsText) throw new Error('Content counts are stale.');
  if (fs.readFileSync(path.join(root, 'landing/data/course-counts.json'), 'utf8') !== countsText) throw new Error('Landing content-count copy is stale.');
}
console.log(JSON.stringify({ status: 'passed', ...counts }));
