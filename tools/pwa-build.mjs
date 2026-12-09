import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export function pwaBuild() {
  return {
    name: 'tapinak-pwa',
    apply: 'build',
    async closeBundle() {
      const output = resolve('dist');
      const files = (await readdir(output, { recursive: true, withFileTypes: true }))
        .filter(entry => entry.isFile())
        .map(entry => join(entry.parentPath, entry.name).slice(output.length + 1).replaceAll('\\', '/'))
        .filter(path => path !== 'sw.js' && !/^assets\/v10\/actors-[0-3]\.(json|webp)$/.test(path))
        .sort();
      const template = await readFile(new URL('./pwa-worker.js', import.meta.url), 'utf8');
      if (!files.includes('index.html') || !files.includes('manifest.webmanifest')) {
        throw new Error('PWA kabuk dosyaları derlemede bulunamadı.');
      }
      const digest = createHash('sha256').update(template);
      for (const path of files) {
        digest.update(path).update('\0').update(createHash('sha256').update(await readFile(join(output, path))).digest());
      }
      const cache = 'yesil-tapinak-pwa-' + digest.digest('hex').slice(0, 16);
      await writeFile(join(output, 'sw.js'), template.replace('__PRECACHE_NAME__', cache)
        .replace('__PRECACHE_ENTRIES__', JSON.stringify(files.map(path => './' + path))));
    }
  };
}
