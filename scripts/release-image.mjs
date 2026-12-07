import { execFileSync } from 'node:child_process';

export function imageReference(repository, version) {
  if (!/^ghcr\.io\/[a-z0-9][a-z0-9._-]*\/[a-z0-9][a-z0-9._-]*$/.test(repository)) {
    throw new Error('PIANOOB_IMAGE_REPOSITORY must be a lowercase GHCR image repository');
  }
  if (!/^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/.test(version)) {
    throw new Error('Expected a semantic-release version suitable for an image tag');
  }
  return `${repository}:${version}`;
}

export function prepare(_options, { nextRelease, cwd, env }) {
  const image = imageReference(env.PIANOOB_IMAGE_REPOSITORY, nextRelease.version);
  const commandOptions = { cwd, env, stdio: 'inherit' };
  execFileSync('docker', [
    'build',
    '--label', `org.opencontainers.image.version=${nextRelease.version}`,
    '--label', `org.opencontainers.image.revision=${nextRelease.gitHead}`,
    '--label', `org.opencontainers.image.source=${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}`,
    '--tag', image,
    '.',
  ], commandOptions);
  execFileSync('docker', ['push', image], commandOptions);
}
