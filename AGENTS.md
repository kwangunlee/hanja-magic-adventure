# 작업 안내 (사람과 AI 도우미 모두)

이 저장소는 어린이용 한자 학습 3D RPG입니다. 여러 사람이나 AI 도우미(Claude, Codex 등)가 함께 고칠 때 아래를 지켜 주세요.

## 함께 일하는 방법

- 이 저장소의 `main`이 기준본입니다. 작업 전에 항상 `git pull`로 최신을 받습니다.
- 한 번에 한 도우미가 한 기능을 맡고, 기능마다 브랜치를 만들어 PR로 합칩니다. 같은 파일을 동시에 고치지 않습니다.
- 큰 파일(`js/game.js`, `js/engine.js`)을 고칠 때는 PR 설명에 바꾼 함수를 적어 둡니다.
- 새 지역·이야기·놀이는 되도록 새 콘텐츠 팩 파일로 더합니다(`js/home.js` 참고: `window.GAME_PACKS.push({ ... extend })`). 기존 파일을 덜 건드릴수록 충돌이 적습니다.
- Claude 아티팩트에도 같은 게임이 있습니다. 저장소를 고치면 아티팩트도 같은 파일로 맞춰 올려야 합니다.

## 누가 무엇을 맡나 (충돌을 줄이려고)

| 영역 | 파일 | 맡는 곳 |
| --- | --- | --- |
| 전체 디자인 · 캐릭터 모습과 움직임 | `js/models.js`, `js/engine.js`의 그리기·카메라·후처리, `index.html`의 CSS, `js/world.js`의 소품 모양 | 디자인 브랜치 (astra) |
| 이야기 · 퀘스트 · 놀이 · 생물 · 동네 · 시험 | `js/content.js`, `js/home.js`, `js/life.js`, `js/family.js`, `js/sky.js`, `js/wild.js`, `js/otter.js`, `js/town.js`, `js/exam.js`, `js/tips.js`, `js/puzzles.js`, `js/data.js` | 콘텐츠 작업 (Claude) |
| 공통 (고치기 전에 PR에 적기) | `js/game.js`, `index.html`의 `<script>` 목록 | 둘 다 |

- 디자인 브랜치는 최신 `main`에서 만들고, 끝나면 PR로 `main`에 합칩니다. 합치기 전에 `main`을 브랜치에 한 번 받아 시험을 돌립니다.
- 콘텐츠 팩은 모델을 `M.B[이름]`, `M.person(...)`, `WILD.otterModel()`처럼 이름으로 불러 씁니다. 모델 함수의 이름과 `userData` 구조(`body`, `head`, `legs`, `arms`, 수달의 `b`·`head`·`tail`·`paws`·`fish`)는 바꾸지 않거나, 바꾸면 PR에 적어 주세요.
- `MODELS.tick(m, t, moving, o)`의 자세 이름(`sit`, `lie`, `cook`, `read` … `o.pose`)은 식구 일과(`js/family.js`)가 씁니다. 이름을 바꾸거나 없애지 않습니다.

## 꼭 지킬 것

- **한자 정확성**: `js/data.js`의 훈·음·급수는 한자능력검정시험 배정한자 기준으로 확인된 값입니다. 출처를 확인하지 않고 바꾸지 않습니다.
  - 敎는 한국형 획순 자료가 없어 읽기 카드입니다(`readOnly`).
  - 萬 長 學 韓은 한국 획순을 확인하지 못해 순서 자유 쓰기입니다(`free`).
  - Claude 자유 대화(`js/family.js`)에서도 한자 뜻·소리는 게임 자료에 있는 것만 말하게 되어 있습니다.
- **지도 자료** `v2/js/gpmap.js`는 생성된 파일입니다. 손으로 고치지 않습니다. OpenStreetMap(ODbL) 출처 표기를 지우지 않습니다.
- **2부 지도** `gyeongju/map.json`, `seoul/map.json`도 생성된 파일입니다(`tools/gen_gyeongjumap.py`, `tools/gen_seoulmap.py`). 손으로 고치지 않고, 두 화면 아래쪽의 지도 출처 표기를 지우지 않습니다. 화면과 카메라는 `jagae/scene.js`를 함께 쓰니, 고치면 두 도시를 모두 시험합니다.
- **아이에게 안전하게**: 무섭거나 어른스러운 내용, 개인 정보를 묻는 대사를 넣지 않습니다.
- **주인공 성별**: 남자아이·여자아이 모두 고를 수 있습니다. 동생이 주인공을 부를 때 형·오빠·누나·언니 대신 이름(`{N}`)을 씁니다. 대사의 조사는 `{N이}` `{N가}` `{N아}` 같은 표시로 맞춥니다.
- **새 기능은 팩으로**: 새 종류의 자리·물건은 `window.SPOT_FN[type]`, `window.ENT_FN[kind]` / `ENT_LABEL[kind]`에 등록하고, 매 장면 할 일은 `ENGINE.E.ticks`, 지역을 불러온 뒤 할 일은 `ENGINE.E.sceneHooks`에 넣습니다 (`js/sky.js`, `js/wild.js`, `js/town.js` 참고).
- **생물 보호**: 수달은 천연기념물이라 잡지 않고 사진으로만 남깁니다. 다른 생물 설명도 사실을 확인하고 씁니다.
- 화면 글은 한국어, 글꼴은 Jua(본문)·Gaegu(해설)·Noto Serif KR(한자)입니다.

## 실행과 시험

```sh
python -m http.server 8765          # 게임 폴더에서
node tests/lint.js .                # 한자·대사 연결 점검
node tests/full-playthrough.js out  # 처음부터 엔딩까지 + 곁가지 + 비석 58개 자동 진행 (Playwright 필요)
node tests/side-quests.js           # 우리 집·탈것·낚시·곤충·오락실 곁가지 따라가기
node tests/otter-story.js           # 하천 지킴이 → 발자국 → 수달 사진 → 보고 (화면 사진은 OT/에)
node tests/town-requests.js         # 동네 부탁 여섯 가지를 받고 끝내기
node tests/sky-day-night.js         # 새벽·낮·노을·밤·비·무지개 화면 사진 (SK/에)
node tests/players.js               # 플레이어 세 칸과 남녀 주인공
node tests/otter-friend.js          # 수달이 친밀도 → 히든 미션 → 부탁 셋 → 같이 가기 → 하룻밤
node tests/exam-oldsave.js          # 예전 저장 불러오기 · 실전 모의고사 50문항 · 요일 · 꿀팁
node tests/puzzles.js              # 천재 퍼즐: 답이 하나뿐인지 확인 + 화면에서 풀기 (logic·play·write·home 하나만도 가능)
node tests/city-map.js gyeongju    # 2부 경주 지도: 기차·자동차 도착, 장소 카드, 끌기·확대, 南山 ↔ 火山 (사진은 CM/에). seoul도 같음
```

`?autotest`는 대사와 쓰기를 건너뛰는 시험 모드, `?lowgfx`는 그래픽 낮춤입니다. 고친 뒤에는 세 시험이 모두 오류 없이 끝나야 합니다.
