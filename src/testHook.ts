/** 자동 시험용. 개발 모드에서만 불러오며 배포본에는 들어가지 않는다. */
import * as S from './editor/store'
import * as C from './editor/model/create'
import * as U from './editor/model/groups'
import * as A from './editor/actions'
import * as L from './editor/model/layout'
import * as B from './library/store'
import * as config from './editor/config'
import { FONTS, loadHeld } from './editor/fonts'
import { DEFAULT_THEME } from './editor/model/theme'

Object.assign(window, { S, C, U, A, L, B, CONFIG: { ...config, FONTS, loadHeld, DEFAULT_THEME } })
