import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { GET } from './api/videos'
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
/** 배포한 곳에서 api 폴더가 하는 일을 개발 서버에서도 한다 */
const api = (): Plugin => ({
  name: 'api',
  configureServer({ middlewares }) {
    middlewares.use('/api/videos', async (req, res) => {
      const answer = await GET(new Request(new URL(req.originalUrl!, 'http://localhost'))).catch(() => Response.error())
      res.statusCode = answer.status || 502
      res.setHeader('content-type', 'application/json')
      res.end(await answer.text())
    })
  }
})
export default defineConfig({ plugins: [evenFonts(), api(), react()] })
