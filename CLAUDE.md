# 블로그 제작 웹앱

한 사람이 쓰는 PC 전용 편집 도구. React, TypeScript, Vite.

## 반드시 지킬 것

1. **화면에 설명글을 넣지 않는다.** 이름, 값, 상태(저장하지 못함, 여러 색)만 보인다. 알림은 `자리 부족`처럼 짧은 사실만 쓴다. 사용법, 권유, 빈 화면 안내, 입력칸 예시 문구, 단축키 안내를 만들지 않는다. 사용자가 요청한 문구만 예외다.
2. **덧대지 않는다.** 문제가 생기면 원인이 되는 구조를 고친다. 한 경우만 막는 조건문이나 덮어쓰는 CSS를 추가하지 않는다. 쓰지 않게 된 코드, CSS, 시험은 같은 작업에서 지운다.
3. **값을 흩어 놓지 않는다.** 범위, 기본 크기, 시간은 `src/editor/config.ts`, 원고 편집기의 값은 `src/manuscript/config.ts`, AI 모델과 구성안의 값은 `src/writing/config.ts`, 글꼴 목록은 `src/editor/fonts.ts`, 슬라이드의 색은 `src/editor/model/theme`, 앱 화면의 색, 글자 크기(`--text-*`), 모서리(`--round-*`), 움직임(`--ease`, `--glide`)은 `src/styles/tokens.css`의 변수에만 적는다. 한 파일에서만 쓰는 모양 값은 그 파일 맨 위에 이름을 붙여 적는다. 범위 제한과 반올림은 `model/geometry.ts`의 `clamp`, `round`를 쓴다. 밝은 화면과 어두운 화면의 값을 함께 정한다.
4. **한 파일은 한 가지 일만 한다.** 250줄을 넘기면 나눈다(검사에서 막힌다).

## 구조

| 위치 | 하는 일 | 알면 안 되는 것 |
| --- | --- | --- |
| `editor/config.ts` | 고정값 | 나머지 전부 |
| `editor/model/` | 슬라이드 계산. 원본을 바꾸지 않고 새 값을 돌려준다 | React, 화면, 저장소 |
| `editor/model/theme/` | 메인색과 바탕에서 나오는 색, 무드(글꼴, 글자 크기 네 단계, 여백), 한 슬라이드만 다른 디자인 | 레이아웃 |
| `editor/model/layout/` | 레이아웃 39종, 글 넘침 줄이기, 고친 것을 지키며 다시 배치하기(`rebase.ts`) | React, 저장소 |
| `editor/store/` | 지금 상태, 되돌리기, 글 고치기. `index.ts`로만 쓴다 | 화면 |
| `editor/richtext/` | 글 고치는 칸의 선택 범위와 꾸밈 | 저장소 |
| `editor/actions/` | 단추, 단축키, 메뉴가 함께 쓰는 동작 | 화면 |
| `editor/textStyle.ts` | 글자 꾸밈을 읽고 바꾸는 유일한 길 | 화면 |
| `editor/view/` | 그리기와 입력. 계산은 하지 않고 위 동작을 부른다 | |
| `editor/view/left/` | 왼쪽 메뉴와 화면(추가, 공통, 레이어, 바꾸기, 버전). 열린 화면은 상태의 `pane` | |
| `editor/view/inspector/` | 오른쪽 패널. 고른 것의 속성만 보인다. 고른 것이 없으면 지금 슬라이드의 속성을 보인다 | |
| `editor/view/design/` | 왼쪽 `공통`과 오른쪽 슬라이드 패널이 함께 쓰는 카테고리 | |
| `editor/view/color/` | 색 칸과 색 고르는 창 | |
| `editor/export/` | 슬라이드를 편집 화면과 같은 코드(`SlideView`)로 그려 JPG와 ZIP으로 저장 | 저장소 |
| `manuscript/` | 원고. 들어갈 수 있는 것(`schema.ts`), 블록 계산(`blocks.ts`), 옮길 수 있는 조각으로 나눈 구성(`outline.ts`), 찾기, 붙여 넣기, AI로 고칠 곳(`target.ts`) | 슬라이드 |
| `manuscript/export/` | 네이버에 붙여 넣을 본문과 .docx | 화면 |
| `manuscript/view/` | 원고 화면. 편집은 Tiptap(ProseMirror)이 맡는다 | |
| `writing/` | 구성안과 초안. 설정에서 고른 모델에 부탁하기(`ai.ts`)와 곳마다의 요청(`gemini.ts`, `claude.ts`), 부탁하는 말(`prompts.ts`), 답의 모양(`schemas.ts`), 답을 원고로 바꾸기(`toManuscript.ts`), 고른 곳만 고쳐 쓰기(`rewrite.ts`), 채널의 영상 목록(`videos.ts`) | 슬라이드 |
| `imaging/` | 원고로 이미지 만들기. 원고 읽기(`source.ts`), 부탁하는 말(`request.ts`), 슬라이드로 바꾸기(`shots.ts`), 진행(`job.ts`), 편집 화면의 사진 칸 하나를 다시 그리기(`redraw.ts`), 슬라이드 한 장 다시 만들기(`remake.ts`), 둘이 기다리는 상태(`running.ts`), 메디컬 삽화에서 부위 찾기(`parts.ts`), 그려진 부분 가려내기(`ink.ts`), 이름표 자리 정하기(`placing.ts`)와 담기(`labels.ts`). 모델과 쓸 수 있는 레이아웃은 `config.ts` | 편집기 상태 |
| `writing/guides/` | 글 종류별 지침. AI에 그대로 보낸다 | |
| `/api/` | 브라우저가 바로 읽지 못하는 것을 대신 읽는 서버 함수. Vercel과 개발 서버(`vite.config.ts`)에서 함께 쓴다 | 화면 |
| `useAutosave.ts` | 불러오기와 자동 저장. 원고와 슬라이드가 함께 쓴다 | 무엇을 저장하는지 |
| `App.tsx`, `library/place.ts` | 주소에 따라 블로그, 거래처 설정, 설정, 편집 창을 연다. 알림(`Toast`)과 툴팁은 여기에 하나만 둔다 | |
| `library/` | 거래처, 폴더, 작업의 목록과 동작(`store.ts`). 편집 화면은 `open.ts`로만 읽는다 | |
| `library/view/` | 바깥 틀(`Frame.tsx`)과 왼쪽 메뉴(`SideMenu.tsx`: 거래처 고르기 `ClientSwitch.tsx`, 블로그와 폴더 `BlogMenu.tsx`, 계정 `AccountRow.tsx`), 블로그의 보관함(`LibraryScreen.tsx`), 거래처 설정(`ClientScreen.tsx`), 그 위에 편집 화면을 띄우는 창(`WorkWindow.tsx`) | |
| `screenMode.ts` | 밝은 화면과 어두운 화면 | 편집기 상태 |
| `cloud/` | Firebase와 Google 로그인(`session.ts`), 로그인 화면. 정한 프로젝트가 없으면 로그인 없이 이 PC에만 저장한다. 접근 규칙은 `/firebase/`에 있고 콘솔에 붙여 넣는다 | 편집기 상태 |
| `storage/` | 거래처, 폴더, 작업, 버전, 사진의 저장과 백업, 파일 읽기. 늘 이 PC에 먼저 저장하고(`db.ts`의 `outbox`), 뒤에서 서버와 맞춘다(`sync.ts`) | 편집기 상태 |

- 요소의 속성을 바꿀 때는 `actions`의 `update`, 끌기 동작은 `view/stage/gestures.ts`에 함수로 추가한다.
- 슬라이드의 색과 글꼴은 `color('main')`, `FONT.title`처럼 이름으로 저장한다. 실제 값을 적으면 전체 색을 바꿀 때 따라오지 않는다. 투명도는 `withAlpha`로 주고 `splitAlpha`로 읽는다.
- 레이아웃을 더할 때는 `model/layout`의 종류에 맞는 파일에 만들어 `layouts.ts` 목록에 넣고, `layout/grid`에도 만든다. 이름(`name`)과 묶음(`group`)은 내용이 아니라 배치의 특징으로 짓는다. 고르는 화면의 기호는 `view/layoutGlyphs.ts`에 같은 id로 그린다. 요소마다 겹치지 않는 자리 이름(slot)을 준다. 내용이 들어가는 자리 이름은 `content.ts`의 이름과 같아야 한다.
- 글자 크기는 무드의 네 단계(`cover`, `title`, `item`, `body`)만 쓰고, 한 장에 세 가지를 넘기지 않는다. 한 줄 안의 구분은 굵기와 색으로 한다.
- 슬라이드의 바탕(`ground`)은 흰색, 연한(기본), 어두운, 메인색 네 가지이고, 바탕마다의 색은 `theme/palette.ts`에서만 정한다. 레이아웃은 바탕을 보고 나누지 않고 쓰임에 맞는 이름을 쓴다: 바탕 `paper`, 카드를 놓는 바탕 `field`와 카드 `card`, `paper`에 놓는 면 `soft`, 번지는 색 `fade`, 글자가 놓이는 사진을 덮는 색 `shade`와 그 위의 글자 `onShade`. `white`는 사진 위의 점처럼 늘 흰 것에만 쓴다.
- 디자인은 `doc.theme`에, 한 슬라이드에서만 다른 값은 `slide.look`에 있다. 읽을 때는 화면에서 `useTheme`, 배치할 때 `envOf(doc, slide)`를 쓴다. 왼쪽 `공통`은 모든 슬라이드(`all`), 오른쪽 패널은 지금 슬라이드(`one`)를 바꾼다. 두 곳이 함께 쓰는 카테고리는 `view/design/`에 두고, 범위와 값은 `useDesign`으로 읽어 동작에 넘긴다.
- 소제목(`lead`)은 제목으로 이어지는 말에만 쓴다. '진행 단계' 같은 분류 이름이면 비워 둔다.
- 제목과 맺음말은 `layout/parts.ts`의 `frame`으로 놓는다. 그림의 크기는 칸 크기를 따라 줄어들게 한다.
- 내용은 `b.top`과 `b.bottom` 사이에, 끝까지 채우는 사진과 면은 `b.floor`까지 놓는다. 로고는 아래 가운데에 놓이고 그만큼 이 값들이 줄어든다. 표지와 마무리만 `logo`로 위쪽 자리를 정한다. 공통 패널이나 로고 속성에서 바꾼 자리가 앞서므로, 끝까지 뻗는 칸은 `b.ceil`에서 시작해 `b.floor`에서 끝낸다.
- 사진과 글이 공간을 나누어 쓰면 사진의 크기는 `b.photoSize`로 정하고, 글과 맞닿은 가장자리를 `photoEdges`에 적는다. 사진의 크기를 바꾸면 글 영역이 남은 곳을 채운다.
- 앱에 담는 글꼴은 `src/heldFonts.ts`에 넣는다. 첫 화면에 필요한 기본 글꼴만 `src/fonts.ts`에 둔다. 글의 크기를 재기 전에는 `loadFamilies`로 글꼴을 기다린다.
- 무드를 더할 때는 `theme/moods.ts`에 넣는다. 배치하는 방식(`arrangement`)이 `cards`면 레이아웃의 `build`를, `grid`면 `layout/grid`에 같은 id로 만든 이름과 배치를 쓴다. 무드에 맞는 레이아웃은 `arranged`로 읽는다. 레이아웃 안에서 무드를 보고 모양을 나누지 않는다.
- `layout/grid`의 선은 `rowRule`, `colRule`로만 긋는다(1px). 칸은 `cells`로 빈틈없이 놓고, 사진은 칸을 채운다. 고르는 화면의 기호는 실제 배치에서 만들어진다(`view/gridGlyph.ts`).
- 레이아웃 전체 모습은 `node tests/layouts.mjs <폴더> <무드> <바탕>`으로 한 장에 모아 본다.
- 패널의 입력은 `view/fields.tsx`와 `view/inputs.tsx`의 부품을, 색은 `ColorField`를 쓴다. 켜고 끄는 것은 `Toggle`을 쓴다. 되돌리는 단추는 카테고리(`Section`) 제목에 하나만 있다. 바꿀 수 있는 값에는 모두 되돌리기(`reset`)를 주면 `Section`이 모아 한 단계(`asOne`)로 되돌린다. 칸이 없는 값은 `ResetValue`로 준다. 요소는 `resetEls`, 글자는 `resetTexts`, 나머지는 `resetTo`로 만들고, 처음 값은 `initial()`에서 읽는다. 요소의 값 하나를 그대로 조절하는 칸은 `bindEls`의 `slider`, `choice`로 잇는다. 여러 값을 함께 바꾸는 규칙은 화면이 아니라 `actions`에 둔다.
- 처음 값은 레이아웃이 놓은 요소는 레이아웃이 정한 값, 직접 넣은 요소는 넣은 순간의 모양(`made`)이다. 요소를 새로 넣거나 복사하는 동작은 `ops.born`을 거친다.
- 잠금(`locked`)은 배치만 고정한다. 레이아웃이 놓은 요소는 잠긴 채로 시작한다. 위치, 크기, 레이어 순서, 요소의 개수를 바꾸는 동작은 `unitLocked`나 `withSelection`을 거치고, 글, 사진, 꾸밈과 레이아웃 항목의 개수와 순서는 잠겨 있어도 바꾼다. 잠긴 사진을 끌면 칸 안에서 사진의 위치가, 끄는 중에 휠을 굴리면 사진의 크기가 바뀐다.
- 앱 화면의 글자색은 `--ink`, `--sub`만 쓴다. `--mute`는 선과 아이콘용이다. 24px보다 작은 단추에는 `hit`을 붙여 누르는 영역을 넓힌다.
- 아이콘만 있는 단추의 이름은 `data-tip`에 적는다(`IconButton`은 저절로 넣는다). 브라우저의 `title`은 쓰지 않는다.
- 여닫는 창은 `usePopup`을 거친다. 닫힐 때 키보드 초점을 열기 전의 자리로 돌려준다.
- 고르기 전에 미리 보일 때는 바꾸는 동작을 그대로 `tryOut`에 넘기고 `endTrial`로 되돌린다. 미리 보이기용 동작을 따로 만들지 않는다. 글꼴처럼 불러올 것이 있으면 `ready`로 준다.
- 저장소는 `transact`로만 쓴다. 사진은 내용으로 만든 이름으로 한 번만 저장하고(`photos.ts`), 작업과 버전에는 이름만 남긴다. 저장한 글은 `openDoc`이나 `openWork`로 읽는다.
- 메인색은 여러 개를 둘 수 있다. `theme.main`이 지금 보이는 색, `theme.mains`가 정한 색 모두이고 `mainsOf`로 읽는다. 바꾸는 동작은 `actions/mains.ts`에 둔다.
- 공통 설정을 되돌리면 거래처의 디자인(`house`)이 된다. 거래처 설정은 여러 메뉴가 함께 쓰는 `공통`과 메뉴마다의 탭으로 나누고, 디자인은 예시 슬라이드를 편집 상태에 올려 같은 부품으로 고친다. 고친 것은 `drafts.ts`의 `createDrafts`로 모아 두었다가 `저장`을 누를 때 한 번에 저장하고, 거래처의 색을 따르던 작업에도 그때 입힌다(`saveClient`, `followMains`). 공통에는 병원 정보만, 메뉴의 탭에는 그 메뉴에서 쓰는 것을 둔다. 화면은 `library/view/client`의 `Row`(아이콘, 이름, 설명)로 짜고, 그 안의 칸은 편집기와 같은 부품을 쓴다. 이 화면의 설명은 사용자가 요청한 예외다.
- 작업은 슬라이드(`doc`)와 원고(`manuscript`)로 이루어지고, `savePart`로 따로 저장하며 버전도 따로 남긴다. 버전은 직접 저장할 때(`library/keep.ts`)만 생긴다. 작업은 원고부터 열리고, 이미지 편집기의 카테고리(`Section`)는 모두 접힌 채 열린다. 패널 자체를 여닫는 기능은 두지 않는다. 두 화면의 위쪽은 `library/view/WorkBar.tsx`를 함께 쓴다. 한 번 연 탭은 `inert`로 뒤에 남겨 되돌리기를 지킨다.
- 원고는 제목 하나와 블록들이다. 블록을 더하면 `export/html.ts`와 `export/docx.ts`에도 더한다. 블록 사이의 빈 줄은 저장하지 않고 내보낼 때 넣는다. 다른 곳의 글은 `paste.ts`에서 짜임새와 굵기, 밑줄만 남긴다. 편집기마다 schema가 다르므로 다른 편집기의 노드는 JSON으로 옮긴다.
- 글 쓰는 규칙은 `writing/guides`의 지침에만 적는다. 다른 글의 원고 문장을 예시로 AI에 보내지 않고(이미지를 만들 때 그 글의 원고만 보낸다), 원고 전체를 바꾸는 것은 `replaceManuscript`를 거친다. 거래처에 올려 둔 병원 이미지는 `Client.photos`, 원고 하단에 넣는 이미지는 `Client.banners`에 있고(종류와 차례는 `manuscript/endings.ts`), 원고의 자리와 이미지 구성에는 id만 적는다. 거래처와 상관없는 설정은 설정 메뉴(`library/view/SettingsScreen.tsx`)에 둔다. 인증키는 `storage/account.ts`로만 읽고 쓰며 백업에 넣지 않는다. AI에는 늘 `ai.ts`의 `generate`와 `draw`로 부탁한다. 연결을 확인한 곳의 모델만 고를 수 있고, 그림과 그림 속 자리 찾기는 Gemini만 한다.
- 병원 이미지로 만든 슬라이드에는 그 이미지의 id(`clinicPhoto`)를 적는다. 원고와 .docx는 고친 슬라이드가 있으면 `manuscript/places.ts`의 `editedPhoto`로 그 모습을 보인다. 원고에서 슬라이드로 가는 것은 주소의 `/image/<id>`와 `actions/visit.ts`가 맡는다.
- 새 작업의 슬라이드는 `unstarted`로 시작하고, 이때 이미지 탭에는 `StartImages`가 보인다. 이미지마다의 프롬프트(원고를 바탕으로 AI가 적은 것)와 덧붙인 의견은 `brief.images`에, 편집을 시작한 뒤에는 사진 요소의 `ask`에 저장하고, 만든 그림은 `편집하기`를 누를 때까지 `imaging/job.ts`에만 있다.
- AI로 다시 만들거나 고치는 칸은 `writing/view/AskAgain.tsx`를 쓴다. 원고에서 고칠 곳은 `setTarget`으로 정하고, 고치지 않은 블록과 이미지의 자리는 원래 것을 그대로 둔다. 모든 이미지를 다시 만들 때(`startAgain`)는 `편집하기`를 누를 때까지 편집하던 슬라이드를 그대로 둔다.
- 작업과 거래처처럼 되돌릴 수 없는 것은 `useAgain`으로 한 번 더 눌러야 지워진다. 메뉴에서는 `again`을 준다.
- 바깥 화면은 늘 거래처 하나를 본다. 지금 거래처는 `shownClient`로만 읽고 `show`로 바꾼다. 거래처마다 있는 메뉴는 `SideMenu`의 `nav`에, `SideRow`로 더하고, 거래처와 상관없는 것은 계정의 더 보기(`AccountRow`)에 더한다.
- 보관함에서 작업을 끄는 것은 `library/view/useWorkDrag.ts`, 여러 개 고르기는 `usePicks.ts`가 맡고, 둘 다 `followDrag.ts`로 마우스를 따라간다. 받는 자리에는 `data-spot`에 폴더나 거래처의 id를, 고를 수 있는 것에는 `data-item`에 id를 적는다.
- 이름을 찾는 곳은 `library/find.ts`의 `finder`를 쓴다. 초성과 쓰던 글자도 찾는다. `find`가 `null`이면 검색이 닫힌 것이다.
- 보관함의 `⋯` 메뉴와 오른쪽 클릭 메뉴는 `library/view/menus.ts`의 같은 목록을 쓴다. 고른 것 모두에 하는 일은 `library/clipboard.ts`에 둔다.
- 떠 있는 메뉴는 `view/Menu.tsx`의 `Menu`와 `MenuButton`을 쓴다. 나타나는 움직임은 `@starting-style`로, 사라지는 움직임은 `useLeaving`으로 준다.
- 모든 변경은 `commit`을 거친다. 한 동작은 되돌리기 한 단계다.

## 끝내기 전에

개발 서버를 켠 상태에서 모두 통과해야 한다.

- `npm run format`
- `npm run check`: 타입, 코드 규칙, 서로 물린 참조, 형식
- `npm run test:e2e`: 실제 브라우저 조작 시험. 기능을 더하면 `tests/e2e/suites`에 시험도 더한다. 전체 시험은 기능을 바꿀 때만 돌리고, 로고나 색처럼 모양만 바꾸면 `npm run check`와 화면 확인, 관련 시험만 한다
- `npm run build`
