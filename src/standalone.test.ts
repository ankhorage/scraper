import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, test } from 'bun:test';

interface PackageManifest {
  readonly name: string;
  readonly version: string;
}

describe('packed consumer', () => {
  test(
    'imports the public API and type-checks a TypeScript consumer',
    testPackedConsumerAsync,
    60_000,
  );
});

const testPackedConsumerAsync = async (): Promise<void> => {
  const repositoryRoot = process.cwd();
  const manifest = await readPackageManifestAsync(join(repositoryRoot, 'package.json'));
  const archivePath = join(repositoryRoot, createArchiveName(manifest));
  const consumerDirectory = await mkdtemp(join(tmpdir(), 'ankhorage-scraper-consumer-'));

  try {
    await runCommandAsync(['bun', 'pm', 'pack'], repositoryRoot, consumerDirectory);
    await writeConsumerAsync(consumerDirectory, archivePath);
    await runCommandAsync(
      ['bun', 'install', '--ignore-scripts'],
      consumerDirectory,
      consumerDirectory,
    );
    await runCommandAsync(['bun', 'run', 'bundle'], consumerDirectory, consumerDirectory);
    await runCommandAsync(['bun', 'run', 'typecheck'], consumerDirectory, consumerDirectory);
    await runCommandAsync(['bun', 'run', 'runtime'], consumerDirectory, consumerDirectory);
  } finally {
    await rm(archivePath, { force: true });
    await rm(consumerDirectory, { force: true, recursive: true });
  }
};

const readPackageManifestAsync = async (path: string): Promise<PackageManifest> =>
  JSON.parse(await readFile(path, 'utf8')) as PackageManifest;

const createArchiveName = (manifest: PackageManifest): string =>
  `${manifest.name.replace(/^@/u, '').replace('/', '-')}-${manifest.version}.tgz`;

const writeConsumerAsync = async (directory: string, archivePath: string): Promise<void> => {
  await Promise.all([
    writeFile(
      join(directory, 'package.json'),
      JSON.stringify({
        dependencies: { '@ankhorage/scraper': `file:${archivePath}` },
        name: 'scraper-packed-consumer',
        private: true,
        scripts: {
          bundle:
            'bun build node_modules/@ankhorage/scraper/dist/cli/index.js --target=bun --outdir bundle',
          runtime: 'bun run runtime.ts',
          // The consumer declares no TypeScript; the compiler must come from the packed install.
          typecheck: 'node node_modules/typescript/bin/tsc --noEmit',
        },
        type: 'module',
      }),
    ),
    writeFile(
      join(directory, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          strict: true,
          target: 'ES2024',
        },
        include: ['consumer.ts'],
      }),
    ),
    writeFile(
      join(directory, 'consumer.ts'),
      "import { createWebsiteCrawler, type CrawlOptions, type CrawlResult, type CrawlTimingPhase } from '@ankhorage/scraper';\nimport { CAPABILITIES } from '@ankhorage/scraper/capabilities';\nimport provider from '@ankhorage/scraper/cli';\n\nconst timing: CrawlTimingPhase[] = [];\nconst options: CrawlOptions = { timing: { onPhase: (phase) => timing.push(phase) }, url: 'https://example.com' };\nconst crawler = createWebsiteCrawler();\nconst crawl: Promise<CrawlResult> = crawler.crawlWebsiteAsync(options);\n\nvoid crawl;\nvoid timing;\nif (provider.capabilities !== CAPABILITIES) throw new TypeError('Expected the packed canonical capability catalog.');\n",
    ),
    writeFile(
      join(directory, 'runtime.ts'),
      "import { createWebsiteCrawler } from '@ankhorage/scraper';\n\nconst crawler = createWebsiteCrawler();\nif (typeof crawler.crawlWebsiteAsync !== 'function') {\n  throw new Error('Expected the packed public crawler API.');\n}\n",
    ),
  ]);
};

const runCommandAsync = async (
  command: [string, ...string[]],
  cwd: string,
  temporaryDirectory: string,
): Promise<void> => {
  const result = Bun.spawn({
    cmd: command,
    cwd,
    env: {
      ...process.env,
      BUN_INSTALL_CACHE_DIR: join(temporaryDirectory, 'bun-cache'),
      NODE_PATH: '',
      TMPDIR: join(temporaryDirectory, 'tmp'),
    },
    stderr: 'pipe',
    stdout: 'pipe',
  });
  const exitCode = await result.exited;
  const output = `${await new Response(result.stdout).text()}${await new Response(result.stderr).text()}`;

  expect(exitCode, output).toBe(0);
};
