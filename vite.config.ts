import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { METRICS_CSS } from './src/fontMetrics'

/** 앱에 담은 글꼴의 높이를 맞춘다. 주소에서 받는 글꼴은 src/fonts.ts에서 같은 값을 쓴다 */
const evenFonts = (): Plugin => ({
  name: 'even-fonts',
  enforce: 'pre',
  transform(code, id) {
    if (/node_modules[\\/](@fontsource(-variable)?|pretendard)[\\/].*\.css/.test(id))
      return { code: code.replace(/@font-face\s*\{/g, `@font-face { ${METRICS_CSS}`), map: null }
  }
})
export default defineConfig({ plugins: [evenFonts(), react()] })
