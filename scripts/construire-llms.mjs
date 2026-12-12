import { readFileSync, writeFileSync } from 'node:fs'

const lire = chemin => readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8').trimEnd()
const section = (chemin, titre) => lire(chemin).replace(/^#/gm, '##').replace(/^## .*/, `## ${titre}`)
const destination = new URL('../llms-full.txt', import.meta.url)
const contenu = [
  '# morocco-crs — full LLM context',
  '<!-- Generated with npm run docs:llms from README.md, AGENTS.md and src/index.d.ts. -->',
  section('README.md', 'README'),
  section('AGENTS.md', 'How an AI assistant should use morocco-crs'),
  `## Public TypeScript API\n\n\`\`\`ts\n${lire('src/index.d.ts')}\n\`\`\``
].join('\n\n') + '\n'

if (process.argv.includes('--check')) {
  if (readFileSync(destination, 'utf8') !== contenu) {
    console.error('llms-full.txt est désynchronisé. Exécutez npm run docs:llms.')
    process.exitCode = 1
  }
} else {
  writeFileSync(destination, contenu)
}
