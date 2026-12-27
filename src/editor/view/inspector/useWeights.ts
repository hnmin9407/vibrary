/** 고른 글자의 글꼴이 가진 굵기 */
import { WEIGHT_BOLD, WEIGHT_NORMAL } from '../../config'
import { drawnWeight, weightsOf } from '../../fonts'
import { familyOf } from '../../model/theme'
import { useTheme } from '../../store'
import type { currentFormat } from '../../textStyle'

export function useWeights({ ff, fw }: ReturnType<typeof currentFormat>) {
  const family = familyOf(ff, useTheme())
  const [normal, heavy] = [WEIGHT_NORMAL, WEIGHT_BOLD].map(w => drawnWeight(family, w))
  /** 실제로 그려지는 굵기 */
  const drawn = fw === 'mixed' ? fw : drawnWeight(family, fw)
  return {
    drawn,
    options: weightsOf(family),
    /** 굵은 획이 따로 있는지 */
    canBold: heavy > normal,
    bold: heavy > normal && drawn !== 'mixed' && drawn >= heavy
  }
}
