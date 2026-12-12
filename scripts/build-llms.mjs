import { readFileSync, writeFileSync } from 'node:fs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').trimEnd()
const section = (path, title) => read(path).replace(/^#/gm, '##').replace(/^## .*/, `## ${title}`)
const full = [
  '# morocco-crs — full LLM context',
  '<!-- Generated with npm run docs:llms from README.md, AGENTS.md and src/index.d.ts. -->',
  section('README.md', 'README'),
  section('AGENTS.md', 'How an AI assistant should use morocco-crs'),
  `## Public TypeScript API\n\n\`\`\`ts\n${read('src/index.d.ts')}\n\`\`\``
].join('\n\n') + '\n'

const index = [
  read('README.md').split('\n\n', 2).join('\n\n'),
  '`@akal-labs/morocco-crs` is an ESM package and private local candidate, not an npm release. Geographic arguments are longitude then latitude in decimal degrees. Projected arguments are easting then northing in metres. Always obtain the source zone for projected input. This library does not guarantee field accuracy.',
  '## Usage',
  [
    '- [How an AI assistant should use this library](AGENTS.md): Named imports, five complete examples, axis/units/zone checks and warning handling.',
    '- [README](README.md): Lambert Morocco to GPS, GPS to Lambert Morocco, local CLI, supported EPSG codes and limitations.',
    '- [Local MCP server](mcp/README.md): Install and configure seven stdio tools from a checkout.',
    '- [TypeScript declarations](src/index.d.ts): Complete public API, parameter units, results, errors and examples.',
    '- [Full LLM context](llms-full.txt): Combined English README, assistant guide and TypeScript reference.'
  ].join('\n'),
  '## Optional',
  [
    '- [French README](README.fr.md): Usage and limitations in French.',
    '- [PROJ replay](bench/README.md): Synthetic points, explicit transformation and numerical tolerances.',
    '- [Citation](CITATION.cff): Software citation metadata.'
  ].join('\n')
].join('\n\n') + '\n'

for (const [file, content] of [['llms.txt', index], ['llms-full.txt', full]]) {
  const target = new URL(`../${file}`, import.meta.url)
  if (process.argv.includes('--check')) {
    if (readFileSync(target, 'utf8') !== content) {
      console.error(`${file} is out of date. Run npm run docs:llms.`)
      process.exitCode = 1
    }
  } else {
    writeFileSync(target, content)
  }
}
