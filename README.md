# 한자 마법 대모험

한자를 직접 써서 주문을 걸며 모험하는 3D 한자 학습 RPG입니다.
먹물 비에 글자를 잃어 가는 관평동과, 먹물 웅덩이 너머 글월나라 여섯 지역을 오가며 악당을 물리치고 친구를 만납니다.

## 바로 하기

GitHub Pages를 켜면 아래 주소에서 브라우저로 바로 할 수 있습니다.

https://kwangunlee.github.io/hanja-magic-adventure/

가로 화면 태블릿이나 PC 브라우저(크롬, 사파리, 엣지)를 권장합니다.

## 내 컴퓨터에서 실행하기

`index.html`을 더블클릭하면 한자 획 자료(`chars.json`)를 읽지 못해 글씨 쓰기가 되지 않습니다. 폴더에서 작은 웹 서버를 켜고 여세요.

```sh
python -m http.server 8000
# 브라우저에서 http://localhost:8000
```

인터넷이 없으면 3D 엔진과 한자 쓰기 라이브러리는 함께 들어 있는 복사본(`dev/three.min.js`, `lib/hanzi-writer.min.js`)을 씁니다. 글꼴은 기본 글꼴로 바뀝니다.

## 들어 있는 것

- 한자 59자: 한자능력검정시험 8급 배정한자 50자 전부와 力 心 上 下 光 風 友 止 雷. 획순대로 직접 써야 주문이 됩니다.
- 모의 8급 시험 (훈음, 독음, 한자 찾기, 필순).
- 관평동: 실제 지도(도로, 관평천, 다리, 건물, 나무)를 돌려 맞춘 기본 맵. 숨은 글자 비석, 방위석, 주민 부탁.
- 글월나라 여섯 지역: 불꽃골, 맑은내, 도깨비숲, 바위산, 구름봉, 묵왕성.
- 5단지 우리 집: 가족, 소파에서 쉬기(기운 회복, 다음 전투 먹물 가득), 어항, 곤충 채집통, 내 방 꾸미기.
- 놀이: 관평천·맑은내 낚시, 공원·숲 곤충 채집, 캐치팡팡 오락실 인형뽑기, 가방과 수집 도감.
- 탈것: 자전거, 씽씽카, 스케이트보드.
- 식구의 하루: 밥 짓기, 텔레비전, 낮잠, 잔소리, 동생과 다툼, 막내 울음, 소파·침대에서 쉬기(밤에 자면 컨디션 최고), 이야깃거리 고르기와 가위바위보.
- Claude 아티팩트에서 열면 식구·동네 사람과 자유롭게 이야기할 수 있습니다(GitHub 판은 정해진 대사).
- 주인공은 남자아이·여자아이 중에서 고릅니다.

## 조작

| 할 일 | 터치 | 키보드 |
| --- | --- | --- |
| 걷기 | 가고 싶은 곳 누르기 | 방향키 / WASD |
| 달리기 | 멀리 누르기 | Shift |
| 말 걸기·조사하기 | 오른쪽 아래 노란 단추 | Space / Enter |
| 탈것 바꾸기 | 왼쪽 아래 탈것 단추 | R |
| 메뉴 펴기·접기 | 오른쪽 위 메뉴 단추 | Q |
| 지도 / 한자 도감 | 메뉴 | M / B |
| 적 공격 막기 | 동그라미가 맞을 때 화면 누르기 | Space |

## 파일 구조

```
index.html          화면, 글꼴, 스타일
chars.json          한자 획 자료 (59자 중 58자, 敎는 읽기 카드)
js/data.js          한자·적·친구 자료
js/models.js        인물·악당·탈것·물고기·곤충 3D 모델과 움직임
js/world.js         지형과 소품
js/content.js       기본 팩: 관평동과 글월나라, 이야기
js/home.js          생활 팩: 우리 집, 오락실, 낚시터·곤충·탈것 자리
js/engine.js        렌더러, 탐험, 전투 무대, 후처리
js/writer.js        한자 쓰기 판
js/audio.js         배경 음악과 효과음 (직접 합성)
js/life.js          가방, 낚시, 곤충 채집, 인형뽑기, 집 꾸미기
js/family.js        식구·동네 사람의 하루, 말풍선, 이야기 나누기, 자유 대화
tests/              자동 시험 (lint, 처음부터 엔딩까지, 곁가지)
js/game.js          게임 흐름, 전투, 저장
v2/js/gpmap.js      관평동 실제 지도 자료 (자동 생성)
```

### 콘텐츠 팩으로 늘리기

새 지역이나 이야기는 `window.GAME_PACKS.push({ id, version, areas, scripts, quests, lines, names, props, extend })` 형태의 팩 파일 하나로 더합니다.
`extend`는 이미 있는 지역에 낚시터, 소품, 문 같은 것을 더할 때 씁니다(`js/home.js` 참고). 저장은 아이디 기준이라 팩을 더해도 예전 저장이 그대로 이어집니다.

### 시험용 주소 옵션

- `?lowgfx` 그래픽 낮춤 (그림자, 후처리, 나뭇잎 흔들림 끔)
- `?nopost` 화면 후처리만 끔
- `?autotest` 자동 시험 모드 (대사와 쓰기를 건너뜀, 개발용)

## 함께 작업하기

여러 사람이나 AI 도우미가 함께 고칠 때의 규칙과 시험 방법은 [AGENTS.md](AGENTS.md)에 있습니다.

## 저장

진행 상황은 브라우저 저장소(localStorage)에 플레이어 세 칸으로 따로 남습니다(처음 화면의 "플레이어 바꾸기"). 다른 기기나 브라우저와는 이어지지 않습니다.

## 사용한 것과 라이선스

- [three.js](https://threejs.org) r149, MIT 라이선스
- [Hanzi Writer](https://hanziwriter.org) 3.7.3, MIT 라이선스
- 한자 획 자료: [Make Me a Hanzi](https://github.com/skishore/makemeahanzi) / hanzi-writer-data. Arphic 글꼴에서 나온 자료로 Arphic Public License를 따릅니다 (`lib/ARPHIC-LICENSE.txt`).
- 관평동 지도 자료(`v2/js/gpmap.js`): Overture Maps 자료로 만들었고 대부분 © OpenStreetMap contributors, ODbL(Open Database License)을 따릅니다.
- 글꼴: Google Fonts의 Jua, Gaegu, Gowun Dodum, Nanum Brush Script, Noto Serif KR (SIL Open Font License)
- 인물, 이야기, 그림은 이 게임을 위해 새로 만든 것입니다.
