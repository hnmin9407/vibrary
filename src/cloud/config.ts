/** Firebase 프로젝트. 둘 다 브라우저에 드러나는 값이고, 자료는 firebase/의 규칙이 지킨다 */
const { VITE_FIREBASE_API_KEY, VITE_FIREBASE_PROJECT_ID } = import.meta.env as Record<string, string | undefined>
export const API_KEY = VITE_FIREBASE_API_KEY ?? ''
export const PROJECT = VITE_FIREBASE_PROJECT_ID ?? ''
/** 정하지 않았으면 로그인 없이 이 PC에만 저장한다 */
export const HAS_CLOUD = !!API_KEY && !!PROJECT
