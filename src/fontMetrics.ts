/**
 * 글꼴마다 다른 글자 높이를 하나로 맞춘다(글자 크기의 1.05배).
 * 이 값이 줄 간격의 최솟값과 같아서, 형광펜과 선택 바탕이 옆줄과 겹치거나 테두리를 넘지 않는다.
 */
export const FONT_METRICS = { ascentOverride: '85%', descentOverride: '20%', lineGapOverride: '0%' }
/** @font-face에 적는 같은 값 */
export const METRICS_CSS = `ascent-override: ${FONT_METRICS.ascentOverride}; descent-override: ${FONT_METRICS.descentOverride}; line-gap-override: ${FONT_METRICS.lineGapOverride};`
