/** 전체 시험: npm run test:e2e, 일부만: npm run test:e2e -- 글자 목록 */
import { createHarness } from './harness.mjs'
import { KINDS, elementSuite } from './suites/element.mjs'
import list from './suites/list.mjs'
import count from './suites/count.mjs'
import fields from './suites/fields.mjs'
import text from './suites/text.mjs'
import { STYLES, styleSuite } from './suites/style.mjs'
import styleMixed from './suites/style-mixed.mjs'
import fonts from './suites/fonts.mjs'
import clipboard from './suites/clipboard.mjs'
import slides from './suites/slides.mjs'
import design from './suites/design.mjs'
import backdrop from './suites/backdrop.mjs'
import edge from './suites/edge.mjs'
import blend from './suites/blend.mjs'
import layouts from './suites/layouts.mjs'
import screen from './suites/screen.mjs'
import storage from './suites/storage.mjs'
import layers from './suites/layers.mjs'
import lock from './suites/lock.mjs'
import controls from './suites/controls.mjs'
import { reset, resetLayouts } from './suites/reset.mjs'
import trial from './suites/trial.mjs'
import color from './suites/color.mjs'
import colors from './suites/colors.mjs'
import logo from './suites/logo.mjs'
import mood from './suites/mood.mjs'
import ground from './suites/ground.mjs'
import scope from './suites/scope.mjs'
import motion from './suites/motion.mjs'
import photoSize from './suites/photo-size.mjs'
import photoWhole from './suites/photo-whole.mjs'
import images from './suites/images.mjs'
import library from './suites/library.mjs'
import folders from './suites/folders.mjs'
import picking from './suites/picking.mjs'
import client from './suites/client.mjs'
import versions from './suites/versions.mjs'
import backup from './suites/backup.mjs'
import exported from './suites/export.mjs'
import manuscript from './suites/manuscript.mjs'
import manuscriptParts from './suites/manuscript-parts.mjs'
import manuscriptOut from './suites/manuscript-out.mjs'
import ai from './suites/ai.mjs'
import remake from './suites/remake.mjs'
import pieces from './suites/pieces.mjs'
import draft from './suites/draft.mjs'
import startImages from './suites/start-images.mjs'
import mobile from './suites/mobile.mjs'
import clinicPhotos from './suites/clinic-photos.mjs'
import squeeze from './suites/squeeze.mjs'
import sync from './suites/sync.mjs'

const WORKERS = 6
const SUITES = {
  ...Object.fromEntries(Object.keys(KINDS).map(kind => [kind, elementSuite(kind)])),
  목록: list,
  '항목 개수': count,
  '글 켜고 끄기': fields,
  글: text,
  ...Object.fromEntries(Object.keys(STYLES).map(name => [`꾸밈-${name}`, styleSuite(name)])),
  '여러 꾸밈': styleMixed,
  글꼴: fonts,
  복사: clipboard,
  슬라이드: slides,
  디자인: design,
  '로고 모습': logo,
  바탕: backdrop,
  '바탕 세 가지': ground,
  '공통과 슬라이드': scope,
  움직임: motion,
  가장자리: edge,
  '사진 혼합': blend,
  '여러 이미지': images,
  레이아웃: layouts,
  화면: screen,
  저장: storage,
  레이어: layers,
  잠금: lock,
  '조절 막대': controls,
  되돌리기: reset,
  '레이아웃의 처음 값': resetLayouts,
  '미리 보기': trial,
  색: color,
  '메인색 여럿': colors,
  '사진 크기': photoSize,
  '사진 원본': photoWhole,
  무드: mood,
  보관함: library,
  폴더: folders,
  '여러 개 고르기': picking,
  거래처: client,
  버전: versions,
  백업: backup,
  '이미지 저장': exported,
  원고: manuscript,
  '원고와 이미지': manuscriptParts,
  '원고 내보내기': manuscriptOut,
  'AI 연결': ai,
  '원고 구성': pieces,
  'AI 다시 만들기': remake,
  초안: draft,
  '이미지 시작': startImages,
  '모바일 원고': mobile,
  '병원 이미지': clinicPhotos,
  '이미지 압축': squeeze,
  '서버와 맞추기': sync
}

async function run(name) {
  const h = await createHarness(name)
  try {
    await SUITES[name](h)
  } catch (e) {
    h.t('끝까지 실행', false, e.message)
  }
  h.t('화면 오류 없음', !h.errors.length, h.errors.slice(0, 5))
  await h.close()
  const { ok, failures } = h.result
  console.log(`${name}: 통과 ${ok}, 실패 ${failures.length}`)
  for (const { label, info } of failures) console.log(`  실패 ${label}`, info)
  return h.result
}

const chosen = process.argv.slice(2)
const queue = Object.keys(SUITES).filter(name => !chosen.length || chosen.includes(name))
const results = []
const work = async () => {
  while (queue.length) results.push(await run(queue.shift()))
}
await Promise.all(Array.from({ length: WORKERS }, work))
const sum = pick => results.reduce((n, r) => n + pick(r), 0)
const failed = sum(r => r.failures.length)
console.log(`전체: 통과 ${sum(r => r.ok)}, 실패 ${failed}`)
process.exit(failed || !results.length ? 1 : 0)
