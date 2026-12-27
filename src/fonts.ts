/** 글꼴을 브라우저에 등록한다. 기본 글꼴은 처음부터, 앱에 담은 다른 글꼴은 heldFonts.ts로 나중에, 나머지는 목록(editor/fonts.ts)의 주소에서 받는다 */
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import { FONTS } from './editor/fonts'
import { FONT_METRICS } from './fontMetrics'

for (const { family, faces = [] } of FONTS)
  for (const { url, weight } of faces)
    document.fonts.add(new FontFace(family, `url("${url}")`, { weight, display: 'swap', ...FONT_METRICS }))
