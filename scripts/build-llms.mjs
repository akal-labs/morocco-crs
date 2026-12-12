import { readFileSync, writeFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').trimEnd()
const section = (path, title) => read(path).replace(/^#/gm, '##').replace(/^## .*/, `## ${title}`)
const target = new URL('../llms-full.txt', import.meta.url)
const content = [
  '# morocco-crs — full LLM context',
  '<!-- Generated with npm run docs:llms from README.md, AGENTS.md and src/index.d.ts. -->',
  section('README.md', 'README'),
  section('AGENTS.md', 'How an AI assistant should use morocco-crs'),
  `## Public TypeScript API\n\n\`\`\`ts\n${read('src/index.d.ts')}\n\`\`\``
].join('\n\n') + '\n'

if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8') !== content) {
    console.error('llms-full.txt is out of date. Run npm run docs:llms.')
    process.exitCode = 1
  }
} else {
  writeFileSync(target, content)
}
