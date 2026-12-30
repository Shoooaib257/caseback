import type { Fact, Watch } from './schema';

export function toMarkdown(w: Watch) {
  const facts = (title: string, list: Fact[]) =>
    `## ${title}\n\n` + (list.length ? list.map((f) => `- **${f.title}.** ${f.text} (p. ${f.cite.page})`).join('\n') : `The manual does not cover this.`);
  return [
    `# ${w.brand} ${w.model}`, `Module/calibre ${w.module}. ${w.intro}`, `Original manual: ${w.source.url}`,
    '## Buttons\n\n' + w.buttons.map((b) => `- **${b.label} (${b.name})**: ${b.summary}`).join('\n'),
    ...w.lessons.map((l) => `## ${l.title}\n\n` + (l.cautions ?? []).map((c) => `**Before you start:** ${c.text} (p. ${c.cite.page})\n\n`).join('') + l.steps.map((s, i) => `${i + 1}. ${s.text} (p. ${s.cite.page})`).join('\n')),
    facts('Modes', w.modes), facts('Special features', w.special), facts('Battery', w.battery), facts('Water resistance', w.water),
    '## Display symbols\n\n' + (w.symbols.length ? w.symbols.map((s) => `- **${s.symbol}**: ${s.meaning}`).join('\n') : 'The manual lists none.'),
    '## Troubleshooting\n\n' + w.troubleshooting.map((t) => `### ${t.problem}\n` + t.steps.map((s) => `- ${s.text} (p. ${s.cite.page})`).join('\n')).join('\n\n'),
  ].join('\n\n') + '\n';
}
