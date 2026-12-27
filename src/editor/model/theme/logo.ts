/** 로고를 보이는 방법. 모든 슬라이드에 함께 정하고, 슬라이드마다 다르게 할 수 있다 */
export type LogoPlace = 'topLeft' | 'top' | 'topRight' | 'bottomLeft' | 'bottom' | 'bottomRight'
export type LogoTone = 'original' | 'auto' | 'white' | 'dark'
export const LOGO_TONES: { value: LogoTone; name: string }[] = [
  { value: 'original', name: '원본' },
  { value: 'auto', name: '자동' },
  { value: 'white', name: '밝게' },
  { value: 'dark', name: '어둡게' }
]
/** room: 로고가 놓일 줄을 내용이 비켜 준다, over: 레이아웃은 그대로 두고 위에 얹는다 */
export type LogoFlow = 'room' | 'over'
export interface LogoStyle {
  /** 기본 크기에 견준 크기(%) */
  scale: number
  /** 투명도(%). 100이면 비치지 않는다 */
  opacity: number
  tone: LogoTone
  flow: LogoFlow
  /** 없으면 레이아웃이 정한 자리 */
  place?: LogoPlace
}
export const DEFAULT_LOGO: LogoStyle = { scale: 100, opacity: 100, tone: 'original', flow: 'room' }

/** 따라야 할 값(base)과 다른 것만 남긴다 */
export const ownStyle = (base: LogoStyle, style: LogoStyle): Partial<LogoStyle> =>
  Object.fromEntries(Object.entries(style).filter(([key, value]) => value !== base[key as keyof LogoStyle]))
