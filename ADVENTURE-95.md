# 한자 마법 대모험 · 시험 브랜치 인수인계

`codex/adventure-95`는 원격 main의 `ecfd2df`에서 분리하고 기존 캐릭터·수달이·호환성 작업을 병합했다. 가족이 쓰는 main과 원본 GitHub Pages에는 적용하지 않았다. 수정판은 [별도 GitHub Pages](https://kwangunlee.github.io/hanja-magic-adventure-preview/)를 쓴다. Claude 아티팩트와의 동기화도 하지 않았다.

## 긴급 수정 · 침대에서 일어나기 (3차 이후, 정기 4차와 별도)

- 이전 프리뷰 `e4b7772`에서 침대를 한 번 눌렀다. 캐릭터가 누운 채 수면 대기 시간이 남아 있어 11초 동안 게임 시각이 90분씩 네 번 뛰고, 기운은 21에서 100까지 올랐다. 수면 연출이 끝날 때마다 바로 다음 수면이 시작되어 이동할 수 있는 순간이 거의 없었다.
- `js/family.js`에서 잠을 완료할 때 먼저 누운 자세와 타이머를 해제한다. 시간과 기운은 한 번만 바꾸고 침대 옆에서 저장한다. 낮잠은 90분, 밤잠은 가까운 오전 7시까지다. 자정이 지난 뒤 잠들어도 같은 날 활동 기록이 지워지지 않는다. 기존에 건너뛴 게임 시간은 소급해서 바꾸지 않는다.
- `js/game.js`의 저장·지역 입장·행동 처리, `js/life.js`와 `adventure.css`의 침대 버튼을 수정했다. 눕기 전에 수면 시간을 표시한다. 일어나기 버튼과 이동, 메뉴 열기, 나가기로 잠을 취소할 수 있다. 기존 저장의 침대 위 좌표는 집 안에서만 침대 옆으로 보정한다. 저장 키와 형식은 그대로다.
- `node tests/bed-rest.js 이전.html 수정.html`로 재검사한다. Chromium 모바일 WebGL에서 침대 위 저장을 불러와 낮잠 한 번으로 기운이 21에서 76이 되고 다시 불러와도 정상인지 확인했다. 렌더링을 생략한 입력 시험에서는 자정 전후 취침, 잠들기 전 저장과 취소, 나가기, 다른 저장 칸 보존을 확인했다. 실제 iOS Safari는 확인하지 못했다.
- 이전판의 테스트 캐릭터 세 명을 각각 불러와 레벨·동전·한자·가방과 가족판 저장 값이 유지됨을 확인했다. 한자 연결, 현관, 이동, 곁가지, 엔딩과 한자 59자 진행 시험을 통과했다.

## 긴급 수정 · 집에서 나가기 (3차 이후, 정기 4차와 별도)

- Safari에서 캐릭터가 움직여도 현관으로 나갈 수 없다는 제보가 있었다. 입장 위치에서 출구까지의 거리는 기존 판정 반경인 1.8과 같고, 실내 매트는 터치 대상에 들어 있지 않았다. 메뉴가 열리면 하단 행동 버튼도 숨겨진다.
- 집과 오락실 안에서는 작은 지도 아래에 **나가기**를 표시한다. 메뉴를 열어도 사용할 수 있다. 집 현관 근처 판정은 2.45로 넓히고 금색 화살표 매트에 터치 판정을 연결했다. 매트에 서 있기만 해서는 나가지 않는다. 세 가지 조작 모두 기존 귀환과 저장을 사용하며, 전환 중 중복 입력을 막는다.
- `js/engine.js`의 `loadArea`, `tapGround`와 `js/game.js`의 `enterArea`, `interact` 및 실내 조작판을 수정했다. 저장 키와 형식은 유지했다.
- Chromium 터치 시험에서 이전 프리뷰 `1387261`로 만든 집 안 테스트 저장을 불러왔다. 세로 390×844에서 메뉴를 연 채 방 안에서 나가기, 가로 844×390에서 현관 행동 버튼과 매트 터치, 오락실 귀환을 확인했다. 관평동 저장, 이름·레벨·동전·가방과 다른 두 칸 및 가족판의 테스트 값 보존을 검사했다. `node tests/indoor-exit.js 이전.html 수정.html`로 재검사할 수 있다. 실제 iPhone Safari에서는 확인하지 못했다.
- 한자 연결 검사와 렌더링을 생략한 이동·곁가지·전체 진행 자동 시험을 통과했다. 엔딩과 한자 59자를 확인했다.

## 네 차례 개선 중 3차 완료 · 전투와 던전, 낚시와 인형뽑기

[수정판에서 놀기](https://kwangunlee.github.io/hanja-magic-adventure-preview/index.html) · [낚시 체험](https://kwangunlee.github.io/hanja-magic-adventure-preview/index.html?play=fish) · [인형뽑기 체험](https://kwangunlee.github.io/hanja-magic-adventure-preview/index.html?play=claw) · [2차 소스](https://github.com/kwangunlee/hanja-magic-adventure/commit/3fa71ee)

### 비교한 화면

2차 미리보기 `343bdf4`와 3차 단일 HTML에서 같은 시작 상태와 시간 간격으로 실제 WebGL 화면 아홉 쌍을 비교했다. 아래는 대기 중인 전투장 한 쌍을 제외한 여덟 쌍이다. 글월나라는 844×390, 놀이판은 850×459 캔버스를 사용했다. 조작 버튼과 대사는 캔버스 바깥에 있다.

| 3차 전 | 3차 후 |
| --- | --- |
| ![공격을 받은 먹물 기사](art/review/action3/hit-before.png) | ![불 마법의 타격광과 지면의 충격파](art/review/action3/hit-after.png) |
| ![방어할 때의 노란 고리](art/review/action3/guard-before.png) | ![팔각 방패와 달문이 보이는 방어 장면](art/review/action3/guard-after.png) |
| ![묵왕성 입구에서 바라본 길](art/review/action3/castle-before.png) | ![등불과 연꽃 문양이 이어지는 돌길](art/review/action3/castle-after.png) |
| ![진입 방향에서 글자가 보이지 않던 문](art/review/action3/gate-before.png) | ![양면에 門을 새긴 성문](art/review/action3/gate-after.png) |
| ![왼쪽을 눌러도 중앙 근처에 착수한 찌](art/review/action3/fish-before.png) | ![왼쪽에 착수하고 찌를 가리지 않는 낚싯대](art/review/action3/fish-after.png) |
| ![감기 중인 피라미](art/review/action3/water-before.png) | ![비늘의 반사광과 휘어지는 줄, 수초](art/review/action3/water-after.png) |
| ![정면에서 본 집게와 인형](art/review/action3/claw-before.png) | ![수직 안내선과 천 무늬, 받침대의 그림자](art/review/action3/claw-after.png) |
| ![정면에서 드래그하고 위에서 본 집게](art/review/action3/above-before.png) | ![같은 손동작 뒤 수정된 집게 위치](art/review/action3/above-after.png) |

### 수정 이유와 코드

- 방어 원은 전체 시간의 57.5%에 겹쳤고 완벽 방어는 76%가 지난 뒤에 시작했다. `js/combat.js`의 guardCue와 guardGrade, `js/game.js`의 guardPrompt, `adventure.css`에서 겹치는 때를 90.5%에 맞췄다. 완벽 구간은 글자와 색으로 함께 안내한다. 키를 누른 채로 들어오는 자동 반복은 무시한다. 기존 피해량, 기회 시간, 성공 구간은 유지했다.
- `js/combat.js`의 impact와 pose에서 짧게 밀렸다가 돌아오는 동작, 타격광, 지면 충격파와 방패를 분리했다. 파편은 표적별로 묶어서 그린 뒤 반납한다. 낮은 그래픽 옵션에서 같은 시각의 타격 장면 그리기 요청은 2차 195회, 3차 첫 시안 247회, 최종 177회였다. 평상시 전투장은 165회에서 170회로 늘었다.
- `index.html`에 `js/palace.js`를 등록했다. `js/engine.js`의 loadBattle에서 여섯 지역별 전투 배경과 적 세 명의 간격을 조정했다. `js/wayside.js`의 adorn과 `js/world.js`의 P.gate에 묵왕성 길, 석등, 성문을 연결했다. 양면에 門이 보이며 원래 문 너비와 충돌 범위, 해제 조건은 같다. 마을의 문은 그대로다.
- `js/studio.js`의 onPlane으로 누른 지점에서 수면이나 집게 조준면까지의 위치를 계산한다. `js/angling.js`에서 왼쪽에 던질 때 찌를 가리던 낚싯대를 옮겼다. 물고기의 꼬리 동작, 비늘의 반사광, 수초, 줄의 휘어짐을 조정했다. 다른 손가락이나 키를 떼도 처음 누른 감기가 이어진다.
- `js/catcher.js`에서 시점 전환과 집게 이동을 분리했다. 정면에서는 수직 점선을 표시하고, 천의 무늬는 인형이 움직일 때 따라간다. 시점에 따라 집게를 직접 조준하고 세 갈래 집게의 접촉으로 잡힘과 미끄러짐을 판정한다. 동전과 보상 규칙은 유지했다.

### 재현과 검수

1. `python3 dev/standalone.py /tmp/after.html` 후 `node tests/action-views.js /tmp/after.html after /tmp/views`를 실행한다. 2차 HTML은 같은 방법으로 before를 쓴다. 시스템 Chromium을 쓰면 CHROME_PATH에 실행 파일을 지정한다. 기본은 가로·낮은 그래픽이며 `PORTRAIT=1`과 `STANDARD=1`로 세로, 일반 그래픽을 따로 확인했다.
2. 1000×540 놀이판에서 정해진 한 지점과 두 드래그를 재생했다. 이전판의 찌 착수점 오차는 121.14, 정면과 위에서 본 집게의 이동 오차는 17.37과 4.39였다. 수정판의 가로와 세로에서는 세 경우 모두 소수점 둘째 자리로 0.00이었다. 조준 가능한 범위 안의 표본이며 가장자리는 이동 제한을 적용한다.
3. `node tests/combat-cues.js`로 일반·동작 줄이기 설정과 20·60·120fps의 모의 시간 간격에서 밀림과 복귀, 효과 정리, 방어 판정 경계를 확인했다. 실제 브라우저 입력 처리기에서도 빗나감·보통·완벽·보통 순서로 판정을 확인했다.
4. `node tests/fishing.js`의 1,236개 조건과 `playroom`의 입질 실패·줄 끊김·감기·집게 빈손과 미끄러짐·취소·성공·가방·저장·어항 검사를 통과했다. 첫 시안에서 집게 안내선이 열리지 않던 변수 참조를 바로잡고 다시 실행했다.
5. `lint`, `world-art`의 10개 지역·주민 22종·적 18종, `full-playthrough`의 엔딩과 한자 59자, `side-quests`, `otter-story`와 `byways` 여섯 곳을 확인했다. 자동 진행에서는 매 프레임 장면과 초상화를 그리는 작업을 생략했다. 별도로 두 단일 HTML을 `tests/preview-slots.js`로 열어 세 주인공의 이름·성별·레벨·동전·한자·곤충·물고기와 가족판 세 키를 대조했다. 격리된 시험용 기록만 사용했다.

자체 평가는 **96/100 유지**. 실제 휴대폰에서 장시간 조작했을 때의 발열과 입력 지연, 아이들이 방어 신호를 이해하는지와 던전 탐색의 재미는 더 확인해야 한다. 다음 **4차**는 전체 진행·저장 복구·버그 수정과 네 회차 종합 검수다. 가족판과 main은 변경하거나 병합하지 않는다.

## 네 차례 개선 중 2차 완료 · 주인공과 주민, 관평천 동물

[수정판에서 놀기](https://kwangunlee.github.io/hanja-magic-adventure-preview/) · [1차 소스](https://github.com/kwangunlee/hanja-magic-adventure/commit/f21ff59)

### 화면에서 확인한 변화

1차 배포본 `1ed6656`과 이번 단일 HTML에서 844×390 WebGL 화면 여덟 쌍을 확인했다. 아래 여섯 쌍은 낮은 그래픽 설정이다. 인물은 같은 카메라에서, 흰뺨검둥오리는 같은 좌표와 방향에서 비교했다. 너구리와 수달은 각각 동물을 따라가서 이동 경로에 따라 배경이 다르다.

| 2차 전 | 2차 후 |
| --- | --- |
| ![가게 불빛 앞에서 어두운 얼굴](art/review/cast2/lantern-before.png) | ![밤에 보이는 눈동자와 옷 주름](art/review/cast2/lantern-after.png) |
| ![주인공과 선생님의 옆모습](art/review/cast2/teacher-before.png) | ![고개를 돌린 선생님과 정돈한 수염](art/review/cast2/teacher-after.png) |
| ![낮의 빵집 앞](art/review/cast2/boy-before.png) | ![남자아이와 붓돌이, 제빵사](art/review/cast2/boy-after.png) |
| ![네모난 부리와 단색 날개](art/review/cast2/plumage-before.png) | ![노란 부리 끝과 청록색 거울깃](art/review/cast2/plumage-after.png) |
| ![눈이 하얗게 빛나던 너구리](art/review/cast2/bank-before.png) | ![눈가의 무늬와 발가락, 귀가 보이는 너구리](art/review/cast2/bank-after.png) |
| ![다리 위로 몸이 튀어나온 수달](art/review/cast2/otter-before.png) | ![열린 물길에서 헤엄치는 수달](art/review/cast2/otter-after.png) |

- `js/engine.js`의 attend, nearbyActor, updateExplore에서 거리와 방향, 자세에 따라 주민과 주인공이 서로를 바라본다. 붓돌이는 멈추면 대화 상대나 주인공 쪽으로 기울어진다. drawActors와 renderFrame에서 밤의 인물 조명을 탐험 장면에 한정하고 사진 저장에도 적용한다.
- `js/models.js`와 `js/hero-art.js`에서 주민의 눈빛과 깜빡임, 선생님의 수염과 눈썹, 신발 길이, 두 주인공의 걸음과 급회전 뒤 옷과 머리카락 움직임을 조정했다. 옆모습에서 발견한 치마 주름과 저고리의 겹침도 줄였다.
- `js/wild.js`에서 오리와 너구리의 3D 모델을 다시 만들었다. 오리는 발을 저으며 헤엄치다 머리를 담그고, 너구리는 속도를 낮추며 냄새를 맡는다. 첫 비교에서 오리와 수달이 다리 위로 튀어나왔다. 실제 상판 폭에 따라 수면에 나올 수 있는 범위를 나누고 수달의 긴 잠수는 물속에서 다리를 건너게 했다. 수달 사진 안내 지점을 첫 등장 구간 옆 강가로 옮겼다. `js/otter.js`의 동행 종료 위치에도 같은 범위를 적용했다. 발자국 순서와 저장 형식은 유지했다.

### 검수 기록과 다음 회차

- `python3 dev/standalone.py /tmp/after.html`로 만든 파일과 이전 배포본을 `node tests/cast-views.js /tmp/after.html after /tmp/views` 방식으로 각각 촬영했다. 이전 파일은 두 번째 인자를 before로 준다. 고정 시간 간격으로 게임을 진행한 뒤 실제 장면을 렌더링했다. 다른 두 구도는 오리 수영과 물구나무질이다. `STANDARD=1`로 일반 그래픽의 야간 정면도 확인했다. 낮은 그래픽 야간 정면의 그리기 요청은 전후 313회, 삼각형은 342,591개에서 351,403개로 약 2.6% 증가했다.
- `character-art`, `river-actors`, `otter-art`, `otter-motion`, `heron` 통과. 초당 20·60·120프레임 간격으로 시선과 걸음 복귀, 수달의 탐험과 촬영, 왜가리 착지를 시험했다. 각 조건에서 90초간 확인한 오리와 수달의 상판 노출은 0회였다. 강물에서 시작한 수달의 수중 통과를 각각 29·84·167프레임 확인했다. 이는 모의 시간 간격이며 기기 성능 측정값과는 다르다.
- `lint`, `world-art`의 10개 지역·주민 22종·적 18종, `full-playthrough`의 엔딩·한자 59자, `side-quests`, `otter-story`의 사진 저장과 보고, `otter-friend`의 친밀도 5단계·동행·귀가를 확인했다. `market`은 1차와 수집물 위치, 보행 경로 26개를 대조했다. 자동 진행 중에는 매 프레임 3D 렌더링을 생략했다.
- `players`와 `trail`에서 주인공 전환과 산길 중간 저장을 확인했다. 별도로 `node tests/preview-slots.js /tmp/before.html /tmp/after.html`에서 동일한 임시 주소로 이전판과 수정판을 차례로 열었다. 세 주인공으로 각각 입장해 이름·성별·레벨·동전·한자·잡은 곤충·가방 속 물고기와 가족판 세 키의 보존을 검사했다. 모두 별도 브라우저에서 만든 시험용 기록이다. 실제 가족의 기기나 저장에는 접근하지 않았다.
- 자체 평가는 **96/100 유지**. 일부 근접 구도에서 붓돌이의 손이 주인공 입을 가리고 강변 뒤쪽의 멀리 있는 물체가 잘려 보인다. 휴대폰 실기기의 발열과 장시간 조작감도 미확인이다. 3차는 전투 타격감·던전·미니게임의 그래픽과 조작, 4차는 전체 진행·저장 복구·버그 수정과 종합 검수다. 이번 회차는 작업 브랜치와 별도 미리보기 저장소만 대상으로 했다.

## 네 차례 개선 중 1차 완료 · 관평동 보행로와 집

[1차 수정판에서 놀기](https://kwangunlee.github.io/hanja-magic-adventure-preview/) · [이전 작업 기준](https://github.com/kwangunlee/hanja-magic-adventure/commit/a0b27558b41eb3335bbb44b18a7cfe2fc4029124)

왼쪽과 오른쪽은 같은 위치와 카메라 각도에서 찍은 WebGL 화면이다. 844×390, 낮은 그래픽 옵션으로 비교했다. 일부 장면에서는 배경을 살펴보려고 화면에 고정된 조작부를 숨겼다.

| 1차 전 | 1차 후 |
| --- | --- |
| ![이전 시작 지점](art/review/market/hud-before.png) | ![시작 위치에서 읽을 수 있는 서예 학원 간판](art/review/market/hud-after.png) |
| ![이전 상점가](art/review/market/street-before.png) | ![카메라를 돌려 본 넓은 보행로](art/review/market/street-after.png) |
| ![이전 빵집과 문방구](art/review/market/bakery-before.png) | ![바게트, 색연필과 공책이 보이는 진열창](art/review/market/bakery-after.png) |
| ![이전 저녁 거리](art/review/market/evening-before.png) | ![꽃집, 서예 학원과 오락실의 야간 조명](art/review/market/evening-after.png) |
| ![이전 5단지 야경](art/review/market/dusk-before.png) | ![현관등, 창살과 정원 디딤돌](art/review/market/dusk-after.png) |

### 바뀐 점과 확인한 버그

- 길 건너 배경 주택 15채가 앞을 가리고 골목에서 이동을 막았다. 상가 앞쪽을 벽돌 보행로로 바꾸고 골목이 이어지는 곳에는 꽃밭을 놓지 않았다. 배경 주택은 이전 저장의 수집물 위치를 계산할 때만 남긴다. 지도 원본과 건물 입구 좌표는 그대로다.
- 일곱 상점에 입체 진열대와 가게별 상품, 차양, 야간 조명을 넣었다. 간판 글자가 지워지는 사건에서도 상품으로 가게를 찾을 수 있다. 실제로 지워지는 간판 여섯 개와 계속 보이는 오락실 간판을 확인했다. 탈것 이름표는 카메라가 돌아가도 정면을 보인다.
- 창문에 점처럼 보이는 불빛은 건물별 조명 번호를 화면 픽셀마다 보간할 때 생겼다. 번호를 정수로 복원한 뒤 창문별 점등을 판정한다. 우리 집에는 두 층 창문과 현관등, 진입로 가장자리의 흙과 자갈을 더했다.
- 잎 40개 중 앞의 4개를 저장한 뒤 재진입했을 때 37개가 나타났다. 이미 주운 위치에서 애니메이션용 난수를 하나 덜 쓰면서 뒤쪽 좌표가 밀렸다. 이제 같은 순서로 난수를 쓰고 중복 위치를 거른다. 이전판의 다른 좌표에서 얻은 잎도 수집 수에 포함한다. 기존 수집 기록과 보상은 지우지 않는다. 예전에 배치가 달라졌던 저장에서는 아직 줍지 않은 잎의 위치가 한 번 바뀔 수 있다.

### 재현과 검수

- 이전 배포본은 미리보기 커밋 `0ddb9d0`의 단일 HTML이다. `GAME_URL=http://127.0.0.1:8766 OLD_HTML=/경로/이전판.html node tests/market.js`로 같은 초기 상태의 잎 40개, 곤충 17마리, 탈것 3개 위치를 대조했다. 4개 수집 뒤 남은 36개 좌표, 전부 수집 뒤 0개, 과거 좌표 기록과 양방향 26개 이동 경로를 확인했다.
- `walk`에서 133개 지점에서 집으로 이동하고 표식을 눌러 입장했다. `view`로 세 화면 크기에서 이동과 회전, 확대와 축소를 확인했다. `world-art`에서 10개 지역, NPC 모델 22종, 적 18종을 순회했다.
- `full-playthrough`에서 엔딩과 한자 59자, `side-quests`와 `otter-story`에서 곁가지와 수달 사진 보고를 확인했다. `trail`로 이전판의 임시 저장 세 칸과 가족판 데이터 분리를 확인했고 `byways`로 샛길 여섯 곳의 진행과 중복 보상을 검사했다. 실제 가족 저장에는 접근하지 않았다.
- 자동 진행 시험에서는 3D 장면을 매 프레임 그리는 작업을 생략했다. 화면 비교는 별도로 단일 HTML에서 실제 WebGL 프레임을 그려 진행했다. 같은 시작 구도의 그리기 요청은 179회에서 172회로 줄었고 삼각형은 228,197개에서 248,461개로 늘었다. 이 수치로 휴대폰의 초당 프레임이나 발열을 판단할 수 없다.

### 다음 작업을 위한 메모

- `js/engine.js`에서 gable, tileRoof, decorTex, winGlowTex, buildDecor, place, loadArea, updateExplore를 변경했다. `js/shopfront.js`를 `index.html`의 world.js 앞에 등록하고 `js/world.js`의 P.shop에서 호출한다. 집은 `js/home.js`의 P.aptdoor와 `js/wayside.js`의 porch를 사용한다.
- 자체 평가는 96/100으로 유지한다. 야간 장면에서 인물의 표정이 어둡고, 낮은 각도에서는 화면 가장자리에 가까운 지붕이 동료나 작은 물건을 가릴 수 있다. 다음 2차에서는 같은 야경에서 주인공·주민 얼굴, 동물과 동료의 시선과 움직임을 먼저 본다. 3차는 전투·던전·미니게임, 4차는 전체 진행과 저장 복구를 점검한다.

## 두 손으로 탐험하기

[수정판 플레이](https://kwangunlee.github.io/hanja-magic-adventure-preview/) · [낚시](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=fish) · [곤충](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=bugs) · [인형뽑기](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=claw)

| 기본 구도 | 왼쪽을 끌고 확대한 구도 |
| --- | --- |
| ![기본](art/review/orbit2hud.png) | ![회전과 확대](art/review/orbit2orbit.png) |

- 오른손으로 조이스틱을 밀면 화면을 기준으로 이동한다. 왼쪽 빈 곳을 끌면 좌우로 한 바퀴 돌거나 위아래 각도를 바꿀 수 있다. 노란 나침반 바늘은 북쪽을 가리킨다.
- 두 손가락을 벌리면 가까워지고 오므리면 멀어진다. PC에서는 마우스 끌기와 휠을 쓴다. 기본 카메라 거리의 0.5배에서 1.65배까지 움직인다. **기본**이나 C 키로 시점을 복구할 수 있다. 원래 시점에서 C 키를 누르면 가까이 본다.
- 짧게 누르면 걸어가고 카메라를 돌릴 때는 걷기 명령을 내리지 않는다. 집으로 가는 길 안내는 월드 좌표로 계산하고 화살표만 화면 기준으로 돌린다. 전투, 대화, 사진, 미니게임은 각 화면의 조작을 유지한다.
- [검은사막 모바일 가이드](https://www.world.blackdesertm.com/Ocean/Wiki?wikiNo=100)와 [파이널 판타지 XIV 매뉴얼](https://na.finalfantasyxiv.com/game_manual/operation/)에서 이동과 시점의 독립 조작을 확인했다. [올드 스쿨 룬스케이프 모바일](https://oldschool.runescape.wiki/w/Mobile)의 두 손가락 거리 조절도 참고했다. 이 게임은 기존 오른손 이동을 유지했다.

### 지역과 생물

| 불씨를 되찾기 전 | 불씨를 되찾은 뒤 |
| --- | --- |
| ![꺼진 대장간](art/review/forgecold.png) | ![불꽃이 피는 화덕](art/review/forgefront.png) |

| 수달의 물고기 사냥 | 앞발로 털 고르기 | 돌을 옮기는 사진 |
| --- | --- | --- |
| ![사냥](art/review/otviewhunt.png) | ![털 고르기](art/review/otviewgroom.png) | ![저장 직전](art/review/lastphoto.png) |

[왜가리 관절과 비행 9장](art/places/heron.png) · [맑은내 입구](art/review/lastwater.png)

수달은 강의 굽이에서 좌우 방향을 부드럽게 바꾼다. 잠수할 때도 물속에서 경로를 따라 이동한다. 앞발로 돌을 고르고 옮기기, 물고기 추격과 물기, 세수, 바위 오르기, 구르기와 먹기를 섞었다. 돌놀이는 게임 안에서 만든 행동이다. 수달은 사진으로만 남긴다.

촬영 중에는 야생 수달의 시간이 평소의 68% 속도로 흐른다. 카메라와 피사체를 같은 프레임 안에서 갱신하고 흔들림을 줄였다. 잠수 중에는 필름을 소모하지 않는다. 촬영 후에는 찍은 자세를 유지하고 사진첩과 집 액자는 최고 별점 중 최신 사진을 보여 준다. 사진첩은 기존 16장 제한을 따른다.

왜가리는 발로 밀어 이륙하고 날면서 목을 접는다. 어깨와 손목이 시차를 두고 움직이고 착수 직전에는 발을 앞으로 내민다. [왜가리 종 정보](https://animaldiversity.org/accounts/Ardea_cinerea/)와 [깃털과 비행 특징](https://www.birdspot.co.uk/bird-identification/grey-heron), [수달의 먹이와 행동](https://animaldiversity.org/accounts/Lutra_lutra/)을 참고했다.

### 인물과 전투

| 주민과 동료 | 가족과 적 | 적과 보스 |
| --- | --- | --- |
| ![첫 번째 묶음](art/review/c2cast0.png) | ![두 번째 묶음](art/review/c2cast15.png) | ![세 번째 묶음](art/review/c2cast30.png) |

| 발사 | 방어 | 피격 |
| --- | --- | --- |
| ![불 주문 궤적](art/review/c2fire.png) | ![방패](art/review/c2guard.png) | ![피격](art/review/c2hurt.png) |

위 비교 그림은 동작을 확인하기 위해 UI를 숨기고 게임의 모델과 연출을 지정해 촬영했다. 실제 진행과 보상은 별도의 자동 진행 시험으로 확인했다.

- js/cast-art.js와 js/models.js의 person, build, tick에서 목 회전축과 눈 깜박임, 직업별 옷·소품, 표정, 인사를 조정했다. 묵왕의 가면과 눈이 머리 안으로 파묻히던 문제를 고쳤다.
- js/combat.js, js/engine.js의 updateBattle, camPush, camShake와 js/game.js의 castSpell, hurtEnemy, enemyAct에서 주문의 궤적과 피격, 방어, 복귀를 맞췄다. 공격자가 가장 가까이 다가온 순간에 판정을 보여 준다. 공격력, 먹물 소모, 방어 입력 시간은 유지했다.
- js/catcher.js는 인형 몸통 높이 21~61% 구간의 폭·두께와 회전 방향, 집게 세 발의 접촉을 계산한다. 들다가 미끄러지는 동작과 레일 가속에 따른 흔들림을 더했다. 천의 변형은 간단한 압축과 반동으로 표현했다.

### 버그와 검사 범위

- 바닥의 깊이 충돌을 줄이기 위해 js/engine.js의 surface, mergeInto, buildGround, loadArea와 js/waterside.js에서 지면, 둔치, 길, 물의 그리기 순서를 분리했다. 관평동의 23개 바닥 묶음은 서로 다른 순서를 쓴다. 모든 기기에서 깜박임이 사라졌다고 단정할 수 없다.
- js/trail.js와 js/engine.js의 tapGround, updateExplore, cullScatter, squashDecor에서 시점 조작과 가림 처리를 맡는다. js/wayside.js와 js/world.js는 길가 장식, 수관, 이동 웅덩이, 대장간에 쓰인다. js/landmarks.js의 기존 보스 문양과 샛길은 유지했다.
- js/game.js의 enterArea, refreshArea, interact를 수정했다. 불꽃골 입구에서 첫 프레임이 오기 전에 이동하면 力 수업을 건너뛰어 바위에 막힐 수 있었다. 입장하면서 수업을 예약하고 입구를 이미 지났는데 글자가 빠진 저장도 복구한다. 새 장면은 직전 장면의 이동 잠금을 상속하지 않는다.
- tests/view.js는 844×390, 640×320, 390×844에서 동시 조작, 핀치 중 한 손 떼기, 휠, 탭 이동과 복귀를 확인한다. tests/world-art.js는 지역 10개, NPC 모델 22종과 적 18종, 두 가지 공격의 원위치 복귀와 효과 정리를 확인한다. tests/entry.js는 여섯 지역에 수업을 중단한 기록으로 들어간다.
- tests/otter-motion.js와 tests/heron.js는 초당 20·60·120프레임으로 실행한다. 수달은 촬영 중·평소를 각각 165초씩 관찰했다. tests/otter-art.js는 놀란 경우와 평상시의 잠수 시간, 복귀와 관절을 따로 검사한다.
- 임시 Chromium 프로필에서 이전 배포본의 저장 세 칸과 가족판 키를 비교했다. 브라우저 자동 진행은 렌더링 부담을 줄이고, 그림은 별도로 WebGL에서 촬영했다. 실물 휴대폰의 장시간 성능이나 어린이의 체감 난이도까지 검증한 결과는 아니다.

## 배추흰나비를 잡은 뒤

640×320 화면에서 이전 결과 창의 유일한 버튼 아래쪽이 436픽셀에 놓였다. 844×390에서도 잘렸다. `js/life.js`의 gotCatch와 catchBug에서 저장한 뒤 결과 창을 한 번만 열고, 닫을 때까지 이동과 다른 채집을 멈춘다. ×, 계속 걷기, 빈 곳 탭, Enter, Space, Esc로 닫힌다. 처음 본 곤충은 5초, 다시 잡은 곤충은 3.2초 뒤 자동으로 닫힌다. 직접 연 도감과 사진첩의 읽기 시간은 제한하지 않는다.

`js/engine.js`의 icon에서 나비의 두 날개가 보이게 고정했다. `tests/catch-card.js`는 배추흰나비 채집 성공부터 결과 창, 가방 한 마리, 입력 복귀와 다시 잡기까지 점검한다.

## 관평동에서 길 찾기와 우리 집

[수정판 열기](https://kwangunlee.github.io/hanja-magic-adventure-preview/) · [나무다리](art/places/bridge.png) · [상가 거리](art/places/shops.png)

관평동 미니맵 아래 **우리 집**을 누르면 노란 점을 따라 현관까지 걷는다. 큰 지도에서도 **우리 집 앞까지 걷기**를 선택할 수 있다. 이동 중 **멈춤**을 누르거나 방향키나 조이스틱을 쓰면 즉시 안내를 취소한다. 현관에 도착하면 문이 열리고 **우리 집에 들어가기**가 뜬다. 집 이름이나 문을 직접 눌러도 된다. 길을 걷는 중에는 기존 이야기나 전투를 만날 수 있다.

| 바꾸기 전 | 바꾼 뒤 |
| --- | --- |
| ![문틀 뒤쪽과 앞을 가리는 지붕](art/places/home-before.png) | ![5단지 외관과 정원, 현관 표식](art/places/home.png) |
| ![관평천 물가와 산책로](art/places/stream-before.png) | ![관평천의 얕은 물, 수초와 강변 길](art/places/stream.png) |

그림은 844×390 가로 모드에서 게임 화면의 안내를 숨기고 촬영했다. 관평천 같은 지점에서 낮은 그래픽 설정으로 그리는 삼각형은 1,112,365개에서 247,419개로 줄었다. 실제 기기의 초당 화면 수와 발열은 별도로 측정해야 한다.

### 이동을 담당하는 코드

- `js/walk.js`에서 발밑 원의 반지름을 일반 벽에서 0.225, 한자 장애물과 울타리에서 0.45, 작아졌을 때 0.15로 둔다. 표지판과 가로등에는 걸리지 않는다. 벽에 비스듬히 닿으면 벽을 따라 이동한다. 이동을 짧게 나눠 빠른 탈것이 얇은 울타리를 건너뛰지 않게 한다.
- 직접 갈 수 없는 지점을 누르면 A*로 경로를 찾아 직선으로 통과할 수 있는 구간을 합친다. 물길은 다리에서 건널 수 있다. 문이 열리거나 몸 크기가 바뀌면 다시 계산한다. [Unity의 캐릭터 충돌](https://docs.unity3d.com/Manual/class-CharacterController.html), [Godot의 벽면 이동](https://docs.godotengine.org/en/stable/classes/class_characterbody3d.html#class-characterbody3d-method-move-and-slide), [Unity의 목적지 탐색](https://docs.unity3d.com/Packages/com.unity.ai.navigation@2.0/manual/NavMeshAgent.html)을 참고했다. 실제 구현은 Three.js 지도를 쓰는 자바스크립트다.
- `js/content.js`에서 관평동 보도는 0.95칸, 도로는 0.62칸, 다리는 1.2칸 넓혔다. 좁은 다리의 통행 폭은 1.8칸에서 3칸으로 늘었다. `js/grove.js`에서 밤나무산 큰길을 3.9칸, 옆길을 2.6칸으로 넓혔다. 자동 생성 지도는 유지했다.
- `js/engine.js`에서 instanceGroup, buildDecor, place, placeParty, loadArea, 터치 처리, updateExplore, removeEnt, drawMini, renderFrame을 수정했다. 장식 건물과 나무의 그리기 범위를 조정하고 가리는 물체는 흐리게 한다. 장식과 잎을 배치할 때에는 이전 기준을 유지한다. `js/waterside.js`는 관평천과 맑은내의 물과 마른 강바닥을 구분한다. `js/world.js`는 가게, 등과 나무다리를 그린다.
- `js/home.js`의 aptdoor에 외관과 현관 애니메이션이 있다. 돌아오는 위치와 상호작용 위치는 유지했다. `js/game.js`의 enterArea가 새 건물 안과 겹친 옛 위치를 현관 앞으로 옮긴다. guideHome과 openMap이 안내를 시작한다. `js/trail.js`는 안내 중에만 방향 화살표를 다음 모퉁이 쪽으로 돌린다. `index.html`과 `adventure.css`에 집 버튼과 새 스크립트를 연결했다.

### 재현과 검증

- 서버를 켠 뒤 `GAME_URL=http://127.0.0.1:8766 node tests/walk.js`로 확인한다. 상가 앞 8개 줄을 양방향으로 통과하고 가로등 옆 골목 4곳을 지난다. 빵집 뒤로 우회하고 강 건너편으로 이동한다. 울타리와 小 효과, 집터와 겹친 이전 저장 위치도 확인한다.
- 경로 검사에서는 전투와 대화를 잠시 끄고 주요 지점 18곳과 난수 출발점 115곳에서 집 앞까지 걸었다. 브라우저에서 390×844, 640×320, 844×390의 버튼 터치 영역과 집 안내 취소, 현관 표식 터치 입장을 확인했다. 실제 기기별 화면과 자녀의 도움 없는 집 찾기는 확인이 남았다.
- `tests/trail.js`에서 이전 배포판의 세 저장 칸과 가족판 분리를 확인했다. `tests/full-playthrough.js`의 자동 진행으로 엔딩과 59자 수집을 확인했다. 자동 진행은 대사와 직접 쓰기를 건너뛴다. 경로 시험과 저장 시험에서는 반복 렌더링을 줄였고 위 장면은 배포용 HTML의 WebGL 렌더러로 별도 확인했다.

## 낚시와 채집, 인형뽑기 변경 기록

- [관찰 자료와 어종별 크기](RESEARCH.md)를 정리했다. 물고기 모델은 `js/freshwater.js`, 힘과 줄 계산은 `js/fishing.js`, 조작과 보상 연결은 `js/angling.js`와 `js/life.js`에 있다. 붕어와 잉어의 수염, 메기의 긴 뒷지느러미, 송사리의 입을 비교해 볼 수 있다.
- `js/beetles.js`에서 장수풍뎅이와 사슴벌레 세 종류의 암수를 그린다. 기존 네 ID와 산의 기록은 유지한다. 암컷에는 `_f`를 붙인다. `oak_rhino`와 `oak_deer`는 기존 산 기록에서도 복구한다. 아홉 종 발견은 `oak_master`, 네 쌍 완성은 `oak_pair`로 따로 센다.
- 수정 전에는 집게가 자동으로 맞춰지고 첫 위치에서 바로 성공했다. 이제 빈 곳에서 시작한다. 살짝 걸리면 들어 올리다가 미끄러지며 다시 조준할 방향을 알려 준다. `js/home.js`와 `js/family.js`에 남아 있던 예전 조작 안내도 고쳤다.
- 13개 관찰 칸에 비해 가방은 12칸뿐이다. 산길에서 가방이 가득 차도 기록을 남기고 놓아줄 수 있다. 기존 가방, 집 장식, 최고 기록과 플레이어별 저장 키는 바꾸지 않았다.
- [편집 가능한 Blender 인형 8종](art/forest-friends.blend)은 Blender 4.3에서 만들었다. `blender -b --factory-startup -t 3 -P dev/plush.py`는 원본과 `js/plush-assets.js`를 모두 다시 생성한다. 수작업한 원본은 따로 보관하고 재생성한다. 기존 여덟 인형은 기존 모델을 유지한다.
- `node tests/fishing.js`로 1,236개 조합을 시험한다. `node tests/field-guide.js`는 추적, 암수 비교, 새 인형을 직접 끌어 뽑기, 체험 저장 분리를 검사한다. 로컬 서버 주소는 GAME_URL에 넣는다. 실제 휴대폰의 발열, 손가락 가림과 아이들이 도움 없이 익히는 데 걸리는 시간은 추가 검증이 필요하다.
- 이번 변경은 원본의 `main`과 가족용 페이지를 건드리지 않는다. 별도 수정판에는 기존 수정판과 같은 브라우저의 진행 상황이 이어진다.

## 밤나무산과 3D 놀이 변경 사항

[수정판 열기](https://kwangunlee.github.io/hanja-magic-adventure-preview/) · [곤충 채집 체험](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=bugs) · [퀘스트와 표지판 안내](QUESTS.md)

- `js/grove.js`에 별도 지역과 히든 미션을 등록했다. 도입부를 마치고 가방과 잠자리채를 얻어 곤충을 잡은 적이 있으면 콩이에게서 시작한다. 이전 세이브의 채집 이력도 인정한다. 13곳에서 9종과 그중 네 종류의 암수를 만나며, 기본 두 종을 채집하고 정상 퀴즈를 맞히면 동전 3개를 한 번 받는다. 가방이 가득 차면 기록과 소지품을 유지한다.
- `js/fieldwork.js`에서 수액 유인과 따라잡기, 초록 원에 맞춰 누르기, 관찰 수첩의 회전·시점 전환을 처리한다. 보호 대상인 수달은 사진으로 관찰한다. `js/wild.js`의 photo는 같은 수달 모델과 자세를 촬영에 쓰며 물결은 별도 렌더링한다. 사진 모드가 끝나면 동료와 화면을 복구한다.
- `js/studio.js`가 세 놀이의 Three.js 렌더러를 재사용하고 프레임이 느릴 때만 해상도를 낮춘다. `js/angling.js`는 낚싯대와 릴, 찌와 물결, 물속의 물고기와 꼬리를 그린다. `js/catcher.js`는 좌우·앞뒤 레일, 집게 높이와 관절, 경품 투입구를 구현한다. 사용자가 직접 두 축을 조작해 중심에 맞춘다. 취소하면 동전을 차감하지 않는다.
- `js/game.js`의 say, updateQuest, interact, 설정 화면과 전투 안내를 변경했다. 일반 대사만 한 번 눌러 넘기거나 시간이 지나면 진행한다. 자동 넘김은 설정에서 끌 수 있다. 선택과 쓰기는 기다린다. `js/content.js`에서 여섯 던전의 도입 대사를 줄였다. `js/landmarks.js`에서 던전별 한자와 지형, 정상 전망대를 그린다.
- `js/engine.js`의 place, placeParty, loadArea, updateExplore, 이동 탭, bigMap, drawMini, renderFrame에 경사 지면과 시점, 움직이는 대상 추적, 숨겨진 단서, 놀이·촬영 전환을 반영했다. `js/trail.js`가 조이스틱과 목표 방향을 담당한다. 저장 키, 기존 스토리 진행 플래그와 59자 학습 자료는 유지한다.
- `dev/standalone.py`가 숲과 물속 배경 및 Noto Serif KR 글꼴의 여섯 글자를 HTML에 포함한다. 원본 글꼴 라이선스는 `lib/Noto-CJK-LICENSE.txt`에 있다. 선택한 플레이어의 수정판 저장은 동일 브라우저의 `hanja-preview-95`와 `:p2`, `:p3`에 남는다. 가족판 저장 키와 다르다.
- 등급 표기는 [HanJaro 7급](https://www.hanjaro.com/en/hanja/geup/7), [6급](https://www.hanjaro.com/en/hanja/geup/6)과 각각의 공개 한자 항목을 대조했다. 登·草·花·林·川은 7급, 石은 6급이다. 한국어문회 공식 사이트는 확인 당시 503 응답이었다. 추가 글자는 읽기 전용이며 학습 진도와 시험에 포함하지 않는다.
- `GAME_URL=http://127.0.0.1:8766 OLD_HTML=/경로/이전판.html node tests/trail.js`로 세이브 호환성, 콩이 길 안내, 대사, 조이스틱, 표지판 6개, 저장 후 재입장, 보상 중복, 9종 수첩을 검사한다. OLD_HTML을 생략하면 현 버전에서 초기 저장을 만든다. 채집·퀴즈의 빠른 진행 검사에는 자동 모드를 사용하며, 실제 3D 체험과 입력은 따로 검사한다.

- `js/byways.js`가 글월나라 여섯 지역에 샛길과 복구 놀이를 추가한다. 회복한 물건마다 `detour_지역명` 플래그를 저장하고 보상은 한 번 지급한다. `openQuests`에서 기록을 읽는다. 기존 모험의 순서와 입장 조건은 같다. 공지 두 개가 겹치거나 선택 창을 덮는 현상은 `banner`와 `modal`에서 정리했다.

- `tests/byways.js`는 샛길 6곳이 막히지 않았는지, 오답·힌트·나중에·정답을 거친 뒤 같은 물건에 다시 접근해도 보상이 늘지 않는지 검사한다. 동전 증가분에서 실제로 주운 반짝이 잎 개수를 빼고 대조한다.
- `tests/playroom.js`에서는 원격 렌더링 지연에 영향받지 않도록 집게가 올라가는 첫 프레임을 감지한 후 브라우저 안에서 터치 취소 입력을 보낸다. 낚시와 조준에는 터치와 키보드 입력을 사용한다. 브라우저 검사는 소프트웨어 WebGL 환경에서 진행했다. 진행 검사는 일부 반복 그리기를 생략했고, 화면은 별도로 렌더링해 확인했다.

## 이번 재평가

앞서 매긴 95점은 실제 조작과 장면별 완성도를 충분히 반영하지 못했다. 이번에는 저장, 조작, 놀이와 탐험의 비중을 높여 두 버전을 같은 기준으로 다시 평가했다. 점수는 개발자의 자체 판단이다.

| 검토 항목 | 배점 | 이전 수정판 | 이번 수정판 | 확인한 점과 남은 한계 |
| --- | ---: | ---: | ---: | --- |
| 학습과 이야기 | 20 | 17 | 19 | 여섯 던전의 입장 수업을 중단한 뒤 빠진 글자를 복구하는 경로를 추가했다. 실제 장기 기억 효과는 확인하지 못했다. |
| 터치와 대화 | 15 | 10 | 15 | 상가 통과, 벽면 이동, 장애물 우회, 집 안내와 터치 입장을 확인했다. |
| 낚시와 인형뽑기 | 20 | 11 | 19 | 물고기별 힘과 실패 원인, 직접 조준, 인형 8종을 추가했다. 집게는 몸통 단면과 세 발의 접촉을 기준으로 판정한다. 천의 변형은 단순화했다. |
| 탐험과 수집 | 15 | 10 | 15 | 산의 아홉 종, 암수 네 쌍의 회전 비교, 수달 교감, 가방이 차도 이어지는 관찰 수첩을 확인했다. |
| 캐릭터와 던전 | 15 | 10 | 14 | 관평천과 맑은내, 상가와 집의 외관을 개선했다. 보스까지 가는 큰길은 여전히 직선형이다. |
| 저장과 안정성 | 15 | 13 | 14 | 세 슬롯과 이전판 데이터를 시험했다. 실기기와 장시간 발열 검증은 남았다. |
| 합계 | 100 | 71 | 96 | 직전 자체 평가 95점, 목표 97점. 휴대폰에서의 반복 플레이와 아이들의 실제 반응을 추가로 확인할 필요가 있다. |

## 낚시와 캐치팡팡 변경 내역

- [낚시 체험](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=fish)과 [뽑기 체험](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=claw)은 단일 HTML에서 열린다. 체험은 결제와 보상 저장을 건너뛰며 나가면 제목 화면으로 돌아간다.
- 물고기 8종을 두 낚시터에서 만난다. 입질에 맞춰 새로 누르고, 물고기가 힘을 쓰거나 줄이 팽팽해지면 잠깐 놓는다. 입질을 놓치거나, 줄이 끊기거나, 너무 길게 놓으면 달아난다. 아빠의 황금 찌와 날씨 효과는 유지한다.
- 오락실 다섯 기계에 인형 16종이 있다. 수달이 인형은 기존 이야기에서 받는다. 경품을 배출할 때 인형과 비용을 함께 저장한다. 취소와 실패는 무료다.
- [메기 낚시](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=fish&fish=catfish) · [넓적사슴벌레 암컷](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=bugs&bug=flatstag_f) · [펭귄과 친구들](https://kwangunlee.github.io/hanja-magic-adventure-preview/?play=claw&machine=polar)
- `js/life.js`의 `fishing`, `claw`, `gotCatch`, `showPrize`, `openBag`, `tankMenu`, `decoMenu`에서 진행과 보상, 수집품 화면을 연결했다. `js/home.js`의 `P.plushie`와 `P.clawm`은 인형 전용 모델을 사용한다. `js/engine.js`의 `renderFrame`은 놀이판이 열려 있는 동안 뒤쪽 3D 장면 렌더링을 쉰다. 기존 저장 형식과 동료 모델은 그대로다.
- `GAME_URL=http://127.0.0.1:8766 node tests/playroom.js`는 자동 성공 옵션 없이 입질 실패, 줄 끊김, 손 떼기, 빈손, 미끄러짐, 조준, 취소, 다시 하기, 동전 부족, 가방 한도, 저장 복구, 장식과 어항을 검사한다.

## 먼저 볼 장면

1. 새 캐릭터를 고르고 서예 학원의 등롱과 붓돌이의 붓끝·매듭을 살펴본다. 주인공의 표정과 걷기, 손 흔들기, 주문 동작은 캐릭터 공방에서도 비교할 수 있다.
2. 첫 전투에서 一을 쓴다. 글자의 실제 획 모양이 마법진에 나타난다. 관평천 배경은 관평동 전투에서 사용하고, 다른 지역은 기존 고유 배경 위에 연꽃 문양을 깐다.
3. 탐험 화면의 **가까이** 또는 C 키를 눌러 동료와 표정을 본다. 수달은 사진과 교감만 가능하다.
4. 도감에서 헷갈린 글자를 최대 세 개씩 복습한다. 틀리면 2, 힌트만 썼으면 1을 더하고 혼자 성공하면 2를 뺀다. 우선순위는 최대 6이며 플레이어별로 저장한다. 敎는 읽기만 하고 萬·長·學·韓은 기존 자유 순서를 유지한다.
5. 퀘스트 수첩에서 완료한 지역의 글자 잎을 누르면 관평동에 돌아온 변화를 붓돌이의 시점으로 다시 읽을 수 있다.

## 문제와 변경 범위

- `js/game.js`의 `enterArea`, `victory`에서 도입부의 일회성 지점만 소모하고 중단한 저장을 복구한다. 一 학습, 먹물 비, 첫 승리, 大 학습을 구분한다. 이전 버전은 승리 표식을 기록하지 않았으므로 승리 직후부터 大를 배우기 전까지의 옛 저장은 첫 전투를 한 번 더 할 수 있다.
- `renderCards`, `addDeck`, `openBook`에서 사용할 공격 주문이 없으면 一을 빌리고, 배운 장막 해제 주문도 필요한 턴에 표시한다. 직접 고른 꽉 찬 붓통은 유지한다. `castSpell`은 글자 효과를 재생한다.
- `writeSession`, `practice`, `readQuiz`, `makeTest`, `mockTest`, `openQuests` 및 `js/exam.js`의 `run`은 새 `js/leaf-book.js`를 사용한다. 빠르게 쓰기 단추를 눌렀을 때 첫 시범과 연습이 겹치는 문제도 막았다.
- `save`, `openPlayers`에서 플레이어별 예약 저장을 분리하고 기기 저장 실패를 표시한다. `boot`, `openTitle`에서 획순 자료를 점검하고 표지 뒤의 3D 렌더링을 생략한다. 시험용 단일 파일은 `hanja-preview-95`와 별도 설정 키를 사용하며 기존 클라우드 저장을 읽거나 쓰지 않는다. 소스판은 이전 저장 호환을 위해 원래 키를 쓰므로 테스트는 별도 출처에서 실행한다.
- `js/engine.js`의 `placeParty`, `loadArea` 및 게임의 `refreshArea`에서 동료 시작 자리와 이동 경로를 함께 초기화한다. `updateExplore`는 도입부 카메라와 확대 전환을, `loadBattle`은 적과 동료의 간격 및 `js/arena.js` 무대를 담당한다. `envFor`, `makeScene`은 저사양 설정에서 고비용 환경광을 생략하고 반구광을 보완한다.
- Blender 붓돌이는 몸통, 양팔, 매듭, 붓끝의 5개 피벗을 사용한다. 표정은 게임에서 붙인다. `python3 dev/pack-brush.py Butdol.glb > js/brush-parts.js`로 다시 만든다. `js/hero-art.js`의 공통 조립 코드는 인덱스가 없는 상점 창틀도 처리한다. `js/world.js`에서 상가 소품, `js/models.js`에서 선생님의 갓을 수정했다. 지도 원본, 한자 배정과 훈음은 변경하지 않았다.

## 검증

- 정적 점검은 `node tests/lint.js "$PWD"`, `node tests/character-art.js`, `node tests/otter-art.js`로 수행한다. 門은 기존 두 경로에서 배울 수 있다.
- Playwright가 설치된 환경에서 게임 폴더에 `python3 -m http.server 8766`을 띄운다. 다른 셸에서 `GAME_URL=http://127.0.0.1:8766 node tests/recovery.js`로 도입부 저장 세 종류, 복습, 十만 선택한 붓통에서 실제 포인터로 一을 쓰고 먹물을 회복하는 과정을 확인한다. 승리 직후 저장의 경험치는 8로 유지됐다.
- 같은 GAME_URL에서 `node tests/full-playthrough.js out`으로 엔딩과 59자 수집을 검사한다. 기존 검사에서 빠졌던 선생님 재방문과 敎를 포함했다. `players`, `exam-oldsave`, `side-quests`, `otter-story`, `otter-friend`, `town-requests`, `sky-day-night`도 각각 실행했다. 세 칸 전환, 예전 저장과 50문항 시험, 집과 탈것, 사진·보고, 친밀도 5 및 하룻밤, 부탁 6개와 날씨 상태를 확인했다.
- 진행 검사에서는 소프트웨어 GPU의 부하를 줄이기 위해 연속 장면 렌더링과 초상화 렌더링, 스크린샷을 생략했다. 자동 진행은 위치 이동과 쓰기를 자동화한다. 저사양 모드의 3D 장면은 별도로 Chromium에서 실제 렌더링해 확인했다. 화면 확인용 저장과 전투에는 일부 상황을 직접 설정했다.
- 단일 HTML은 관리형 브라우저가 file 주소를 차단해 로컬 테스트 주소에서 그 파일만 응답하고 나머지 네트워크 요청을 막아 검사했다. WebGL 차단 시 퀴즈와 캐릭터를 확인했다. 실제 태블릿 성능, 아이의 사용성, Claude 계정 간 동기화는 미검증이다.

## 지난 자체 평가 기록

| 항목 | 기존 | 시험판 | 판단 근거 |
| --- | ---: | ---: | --- |
| 독창성 | 15 | 15 | 실제 동네에서 한자를 써서 마법을 부리는 구조 |
| 교육 | 18 | 19 | 틀린 글자와 힌트를 복습에 연결했다. 장기 기억 효과는 미측정이다. |
| 세계관 | 13 | 15 | 지역 복구와 일상의 변화를 여섯 편으로 연결했다. |
| 콘텐츠 | 14 | 15 | 퀘스트 수첩의 다시 읽기와 별도 한자 놀이를 추가했다. |
| 그래픽 | 6 | 13 | 전용 인형·자수·동작·전투 배경을 적용했다. 일부 건물과 조연은 여전히 단순하다. |
| 조작 | 6 | 9 | 확대와 작은 화면 선택창을 개선했다. 실기기 터치 검증이 남았다. |
| 기술 | 4 | 9 | 도입부 복구, 전투 막힘, 로컬 자산, 저장 경고를 보완했다. 기기별 성능과 클라우드 저장 검증이 남았다. |
| 합계 | 76 | 95 | 개발자 자체 평가이며 사용자 만족도 조사나 학습 성과 측정은 아니다. |

## 후속 변경 · 필기, 내 정보, 장비와 전투

- `js/writer.js`에서 손으로 긋는 동안의 먹선을 약 2.5 CSS 픽셀 굵게 했다. 일반 획순과 자유 순서에 같이 적용했다. 판정 기준과 글자 원본은 그대로다. 왼쪽 위 목표는 한 줄로 시작하며 누르면 펼쳐진다.
- 메뉴에서 내 정보 또는 I 키로 능력치, 무기, 주머니를 연다. `js/profile.js`가 담당한다. 기존 설정의 붓 색은 필기 색상이다. 장비는 전투 능력을 바꾼다.
- `js/gear.js`에 난이도와 효과를 모았다. 기본 시작 먹물은 쉬움 5, 보통 4, 어려움 3이다. 쉬움과 보통은 같은 싸움 재시도마다 1칸씩 최대 2칸을 더한다. 매 턴 회복량은 2이며 휘리가 있으면 3이다. 휴식, 식사, 수달이의 응원, 동료, 장비를 반영하고 최대 10칸으로 제한한다. 적과 한자 카드의 원래 비용은 유지했다.
- 무기는 대나무 붓으로 시작한다. 여울 붓은 복주머니 세 곳을 찾으면 열리며 시작 먹물 +1이다. 불꽃골 대장의 불꽃 붓은 공격 주문 위력 +10%다. 바위산 대장의 바위 붓은 최대 체력 +12다. 이전 저장은 해당 장을 마친 표시로도 장비를 연다.
- `js/pouches.js`는 지역 불러오기와 매 프레임 처리에 연결한다. 관평동 6곳과 나머지 6개 지역 2곳씩 총 18곳이다. 각 자리에서 한 번 받는다. 전투 승리 시 먹물병, 복숭아, 주먹밥 순으로 하나씩 주며 대장은 하나를 더 준다. 종류마다 9개를 넘으면 동전 1개로 바꾼다.
- 먹물병 +3과 복숭아 체력 +20은 카드를 고를 때 턴당 하나를 사용한다. 같은 턴에 주문도 쓸 수 있다. 주먹밥은 탐험 중 기운 +25다. 가득 차면 소비하지 않는다. 새 저장 필드 `gear`의 weapon, stock, found, wins, awards는 기존 수집 가방과 독립적이다. 획득과 사용, 장착 때 저장한다.
- 병합 검토 시 `index.html`의 메뉴, 전투 버튼, 스크립트 순서와 `adventure.css`를 함께 확인한다. `js/game.js`에서 키보드 처리, fight, updateUI, syncPocket, chooseCard, castSpell, ultimate, victory, GAME_API를 변경했다. `js/life.js`의 openBag에서 주머니로 연결하고 battleStart에서는 일시 효과의 횟수를 차감한다. 예전의 최대 체력 계산은 GEAR.stats가 맡는다.
- `node tests/gear.js`로 장비 규칙을 확인한다. 서버를 띄우고 `GAME_URL=http://127.0.0.1:8765 node tests/profile.js`로 습득, 장착, 재접속, 전투 사용을 점검한다. `tests/recovery.js`의 먹물 부족 사례는 보통 난이도로 고정했다. 쉬움에서는 첫 턴부터 비용 5인 十을 쓸 수 있다.
- 퀘스트 목록과 조건은 [QUESTS.md](QUESTS.md)에 있다. 기존 메인 1개, 서브 13개, 히든 3개의 진행 조건은 유지했다. 이번에 숲의 두 장수를 추가해 히든은 총 4개다. 게임 안에서 하루 최대 세 가지인 동네 부탁은 토요일에 최대 네 가지다.
