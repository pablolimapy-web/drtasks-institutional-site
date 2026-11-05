/**
 * Downloads the unmodified React Bits Topography JS-CSS source from its
 * official shadcn registry and installs it locally.
 *
 * No hand-written substitute is considered an installed React Bits component.
 * Usage: npm run setup:topography  |  npm run verify:topography
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const registryUrl = 'https://reactbits.dev/r/Topography-JS-CSS.json';
const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(projectRoot, 'src', 'components', 'motion');
const manifestFile = path.join(outDir, 'Topography.reactbits-manifest.json');
const sources = [
  ['Topography.jsx', 'jsx'],
  ['Topography.css', 'css'],
];
const sha256 = content => crypto.createHash('sha256').update(content).digest('hex');

async function verify() {
  let manifest;
  try { manifest = JSON.parse(await fs.readFile(manifestFile, 'utf8')); }
  catch { throw new Error('Topography oficial ainda não instalado: rode npm run setup:topography.'); }
  if (manifest.source !== registryUrl) throw new Error('Origem do Topography não corresponde ao registro oficial.');
  for (const [filename] of sources) {
    const content = await fs.readFile(path.join(outDir, filename), 'utf8');
    if (sha256(content) !== manifest.hashes?.[filename]) throw new Error(`O arquivo ${filename} foi alterado desde a instalação oficial.`);
  }
  console.log('React Bits Topography oficial validado:', manifest.hashes['Topography.jsx'].slice(0, 12));
}

if (process.argv.includes('--check')) {
  await verify();
} else {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  let registry;
  try {
    const response = await fetch(registryUrl, { signal: controller.signal, headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    registry = await response.json();
  } catch (error) {
    clearTimeout(timeout);
    console.error(`Não foi possível instalar o Topography oficial (${error.message}).`);
    console.error('Os arquivos existentes foram preservados. Verifique sua conexão e tente novamente.');
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }

  if (registry) {
    if (registry.name !== 'Topography-JS-CSS' || !Array.isArray(registry.files)) {
      throw new Error('Registro inesperado: o componente não corresponde à variante JS-CSS solicitada.');
    }
    const items = sources.map(([filename]) => registry.files.find(file => file.path === filename));
    const [jsx, css] = items.map(item => item?.content);
    if (typeof jsx !== 'string' || jsx.length < 2000 || !/export\s+default\b/.test(jsx)) {
      throw new Error('O JSX oficial está ausente/incompleto. Os arquivos locais foram preservados.');
    }
    if (typeof css !== 'string' || !css.includes('.topography-container')) {
      throw new Error('O CSS oficial está ausente/incompleto. Os arquivos locais foram preservados.');
    }
    const deps = [...new Set([...(registry.dependencies ?? [])])];
    if (deps.length) {
      console.log('Instalando dependências declaradas no registro:', deps.join(', '));
      const npm = spawnSync('npm', ['install', ...deps], {
        cwd: projectRoot, stdio: 'inherit', shell: process.platform === 'win32',
      });
      if (npm.status !== 0) throw new Error('Falha na instalação das dependências. Fontes originais não foram substituídas.');
    }
    if (registry.registryDependencies?.length) {
      throw new Error('O registro requer dependências de outros registros: ' + registry.registryDependencies.join(', ') + '. Instale-as antes de prosseguir.');
    }

    await fs.mkdir(outDir, { recursive: true });
    const staged = [];
    for (const [filename, key] of sources) {
      const temp = path.join(outDir, `${filename}.reactbits-tmp`);
      await fs.writeFile(temp, key === 'jsx' ? jsx : css, 'utf8');
      staged.push([temp, path.join(outDir, filename)]);
    }
    const manifest = {
      source: registryUrl,
      name: registry.name,
      hashes: Object.fromEntries(sources.map(([filename, key]) => [filename, sha256(key === 'jsx' ? jsx : css)])),
    };
    // Never replace an installed file until the entire registry response and
    // any declared dependencies have been validated successfully.
    for (const [temp, filename] of staged) await fs.rename(temp, filename);
    await fs.writeFile(manifestFile, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
    await verify();
    console.log('Topography.jsx + Topography.css originais instalados.');
  }
}
