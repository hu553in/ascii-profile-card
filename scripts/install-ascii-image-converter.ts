import { appendFile } from 'node:fs/promises';
import { join } from 'node:path';

import { $ } from 'bun';

const { RUNNER_TEMP, GITHUB_PATH } = Bun.env;
if (!RUNNER_TEMP || !GITHUB_PATH) throw new Error('Expected RUNNER_TEMP and GITHUB_PATH');

const version = 'v1.13.1';
const checksum = '5652d8b7ba9efa71837c473d32d223a8a77264bc6e003ae311719a8644df3c56';
const distribution = 'ascii-image-converter_Linux_amd64_64bit';
const archive = join(RUNNER_TEMP, `${distribution}.tar.gz`);
const url = `https://github.com/TheZoraiz/ascii-image-converter/releases/download/${version}/${distribution}.tar.gz`;

await $`curl --fail --location --retry 3 --retry-all-errors --silent --show-error --connect-timeout 15 --max-time 60 ${url} --output ${archive}`;
if (Bun.SHA256.hash(await Bun.file(archive).arrayBuffer(), 'hex') !== checksum) {
  throw new Error('Invalid ascii-image-converter checksum');
}
await $`tar -xzf ${archive} -C ${RUNNER_TEMP}`;
await appendFile(GITHUB_PATH, `${join(RUNNER_TEMP, distribution)}\n`);
