import { registerHooks } from 'node:module'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import fs from 'node:fs'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'next/headers' || specifier === 'next/server' || specifier === 'next/navigation') {
      const nextEntry = path.join(rootDir, 'node_modules', `${specifier}.js`)
      if (fs.existsSync(nextEntry)) {
        return nextResolve(pathToFileURL(nextEntry).href, context)
      }
    }
    if (specifier.startsWith('@/')) {
      const relPath = specifier.slice(2)
      const candidates = [
        path.join(rootDir, 'src', `${relPath}.ts`),
        path.join(rootDir, 'src', `${relPath}.tsx`),
        path.join(rootDir, 'src', relPath, 'index.ts'),
        path.join(rootDir, 'src', relPath),
      ]
      for (const candidate of candidates) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return nextResolve(pathToFileURL(candidate).href, context)
        }
      }
    }
    return nextResolve(specifier, context)
  },
})
