# Contributing

Run `npm ci`, `npm test`, `npm run bench` and `node examples/conversion.mjs` before proposing changes. The test command also builds the offline demo locally and checks the documentation examples. Run `npm run docs:llms` after editing `README.md`, `AGENTS.md` or `src/index.d.ts` to regenerate the full LLM context. With TypeScript installed separately, run `tsc --strict --noEmit --module nodenext types-tests/consumer.mts` to check the declarations against a consumer.

For a coordinate change, document the CRS, coordinate order, units and source of any parameter or sample point. Use synthetic or explicitly redistributable test data. Never include private datasets or local configuration. Update the English and French READMEs together when user-visible behaviour changes. Do not regenerate the frozen fixture simply to make a failing test pass; explain any intentional reference change.

Follow the [Code of Conduct](CODE_OF_CONDUCT.md). This candidate is local and has no public contribution channel yet; share a patch with the maintainer through an existing contact channel. For security reports, see [SECURITY.md](SECURITY.md).
