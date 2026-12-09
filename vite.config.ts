import { defineConfig } from 'vite'
// Legacy art stays in Git for rollback, outside the served/deployed directory.
export default defineConfig({ publicDir: 'public-v11' })
