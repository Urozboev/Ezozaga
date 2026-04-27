const fs = require('node:fs');
const path = require('node:path');

function resolveNextProjectIdFile() {
  const searchPaths = [
    process.cwd(),
    path.join(__dirname, '..'),
    __dirname,
  ];

  try {
    const nextPackageJson = require.resolve('next/package.json', { paths: searchPaths });
    return path.join(path.dirname(nextPackageJson), 'dist', 'telemetry', 'project-id.js');
  } catch {
    return null;
  }
}

const targetFile = resolveNextProjectIdFile();

if (!targetFile) {
  process.exit(0);
}

if (fs.existsSync(targetFile)) {
  process.exit(0);
}

const targetDir = path.dirname(targetFile);
fs.mkdirSync(targetDir, { recursive: true });

const source = `'use strict';
Object.defineProperty(exports, '__esModule', { value: true });
Object.defineProperty(exports, 'getRawProjectId', {
  enumerable: true,
  get: function () {
    return getRawProjectId;
  },
});

const { exec } = require('node:child_process');

async function getProjectIdByGit() {
  try {
    let resolve;
    let reject;

    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });

    exec(
      'git config --local --get remote.origin.url',
      {
        timeout: 1000,
        windowsHide: true,
      },
      (error, stdout) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(stdout);
      },
    );

    return String(await promise).trim();
  } catch {
    return null;
  }
}

async function getRawProjectId() {
  return (await getProjectIdByGit()) || process.env.REPOSITORY_URL || process.cwd();
}
`;

fs.writeFileSync(targetFile, source, 'utf8');
