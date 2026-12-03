# 웹 보드게임 통합 프로그램 설계서

## 1. 목표

틱택토(Tic-Tac-Toe), 커넥트4(Connect Four), 오델로(Reversi)를 **하나의 웹 애플리케이션** 안에서 선택·플레이할 수 있도록 구현한다.  
공통 UI/입력/상태 관리 구조를 재사용하고, 각 게임의 규칙 엔진과 AI는 독립 모듈로 분리한다.

---

## 2. 범위

### 포함
- 3개 게임 선택 메뉴
- 로컬 2인 대전
- 1인 대전: 쉬움/보통/어려움 AI
- 보드 렌더링, 클릭 입력, 승패/무승부 판정
- 되돌리기(Undo), 새 게임, 점수판
- 반응형 레이아웃(데스크톱/모바일)

### 제외(초기 버전)
- 온라인 멀티플레이
- 계정/랭킹
- 3D 보드
- 음성/효과음 고도화

---

## 3. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 렌더링 | Phaser 4 (2D) | 씬/스프라이트/입력 관리가 보드 게임에 적합 |
| 언어 | TypeScript | 타입 안정성, 규칙 엔진 유지보수 용이 |
| 빌드 | Vite | 빠른 개발 서버, 정적 배포 용이 |
| 상태 관리 | 자체 GameSession Store | 게임별 규칙을 캡슐화하기 쉬움 |
| AI | Minimax + Alpha-Beta | 틱택토/커넥트4/오델로에 충분 |
| 저장 | localStorage | 간단한 설정/최고 기록/이어하기 |

---

## 4. 전체 아키텍처

```text
src/
  main.ts
  game/
    GameShellScene.ts        # 공통 씬, 메뉴, 라우팅
    BoardRenderer.ts         # 보드/셀/말 렌더링 공통
    InputController.ts       # 클릭/터치 입력 공통
  games/
    tictactoe/
      TicTacToeRules.ts
      TicTacToeAI.ts
    connect4/
      Connect4Rules.ts
      Connect4AI.ts
    reversi/
      ReversiRules.ts
      ReversiAI.ts
  core/
    GameType.ts
    GameState.ts
    Move.ts
    Player.ts
    GameEngine.ts            # 인터페이스
    GameSession.ts           # 현재 게임 세션 관리
  ui/
    MenuPanel.ts
    ScoreBoard.ts
    DifficultySelector.ts
  storage/
    LocalStorageStore.ts
```

### 4.1 핵심 인터페이스

```ts
export type Player = 'P1' | 'P2';

export interface Move {
  x: number;
  y: number;
  player: Player;
}

export interface GameState {
  board: (Player | null)[][];
  currentPlayer: Player;
  status: 'playing' | 'win' | 'draw';
  winner: Player | null;
  moveHistory: Move[];
}

export interface GameEngine {
  readonly type: 'tictactoe' | 'connect4' | 'reversi';
  createInitialState(): GameState;
  getLegalMoves(state: GameState): Move[];
  applyMove(state: GameState, move: Move): GameState;
  checkStatus(state: GameState): GameState;
  evaluate(state: GameState, player: Player): number;
}
```

---

## 5. 게임별 규칙 설계

### 5.1 틱택토
- 보드: 3x3
- 승리 조건: 가로/세로/대각선 3개 동일
- 무승부: 보드 가득 참
- AI: minimax, depth 9

### 5.2 커넥트4
- 보드: 6행 x 7열
- 입력: 열 선택, 중력으로 아래로 떨어짐
- 승리 조건: 가로/세로/대각선 4개 동일
- 무승부: 보드 가득 참
- AI: alpha-beta, depth 6~8

### 5.3 오델로
- 보드: 8x8
- 입력: 뒤집을 수 있는 위치만 클릭 가능
- 규칙: 상대 말을 양방향으로 끼우면 뒤집기
- 패스: 둘 곳이 없으면 자동 패스
- 종료: 양쪽 모두 둘 곳 없음
- 승리 조건: 말 개수 많은 쪽
- AI: alpha-beta + 위치 가중치 평가

---

## 6. 공통 UI/UX 설계

### 6.1 화면 구성
1. **메인 메뉴**
   - 게임 선택: Tic-Tac-Toe / Connect Four / Reversi
   - 모드 선택: 1P vs AI / 2P Local
   - 난이도 선택: Easy / Normal / Hard

2. **게임 화면**
   - 상단: 현재 게임명, 현재 플레이어, 점수
   - 중앙: 보드
   - 하단: Undo, Restart, Menu 버튼

3. **결과 팝업**
   - 승자/무승부
   - 다시하기 / 메뉴로

### 6.2 반응형
- 보드는 화면 크기에 맞춰 정사각형 유지
- 셀 크기 = `min(availableWidth, availableHeight) / (max(rows, cols))`
- 모바일에서는 버튼을 하단 고정 바 형태로 배치

### 6.3 시각 피드백
- 현재 플레이어 색상 강조
- 마지막 수 하이라이트
- 승리 라인/셀 강조
- 잘못된 입력 시 셀 흔들기 또는 무시

---

## 7. AI 설계

### 7.1 공통 AI 인터페이스
```ts
export interface AIPlayer {
  chooseMove(state: GameState, engine: GameEngine): Move | null;
}
```

### 7.2 난이도
- Easy: 랜덤 또는 얕은 탐색
- Normal: depth 4~6
- Hard: depth 8+ 또는 게임별 최적화

### 7.3 게임별 평가 함수
- Tic-Tac-Toe: 승리/무승부/패배 기반
- Connect Four: 중앙 컬럼 선호 + 연결 가능성
- Reversi: 코너/가장자리/이동 가능 수/말 수 가중치

---

## 8. 상태 흐름

```text
MainMenu
  -> GameSelect
  -> ModeSelect
  -> DifficultySelect (1P 모드일 때만)
  -> GameScene
       -> ApplyMove
       -> CheckStatus
       -> AI Turn (1P 모드)
       -> Update Score
  -> ResultPopup
       -> Restart / BackToMenu
```

---

## 9. 저장 설계

localStorage 키:
- `boardgames.settings`: 음량, 테마, 마지막 선택 게임
- `boardgames.scores`: 게임별 승/패/무승부
- `boardgames.lastSession`: 마지막 게임 상태(선택 사항)

---

## 10. 테스트 계획

### 단위 테스트
- 각 규칙 엔진의 legal move 생성
- 승리/무승부 판정
- 오델로 뒤집기/패스 처리
- 커넥트4 중력 처리

### AI 테스트
- 틱택토: AI가 필승/방어 수 선택
- 커넥트4: AI가 4연결 차단
- 오델로: AI가 코너 선호

### E2E 테스트
- 게임 선택 -> 대국 -> 결과 -> 재시작
- 모바일 화면에서 보드 클릭 가능

---

## 11. 구현 순서

1. 공통 `GameEngine` 인터페이스와 `GameSession` 구현
2. Tic-Tac-Toe 규칙/AI/UI 완성
3. Connect Four 규칙/AI/UI 추가
4. Reversi 규칙/AI/UI 추가
5. 메뉴, 점수판, 난이도, Undo, Restart 연결
6. 반응형 레이아웃 및 모바일 테스트
7. AI 난이도 튜닝 및 버그 수정

---

## 12. 확장 계획

- 온라인 대전: WebSocket 서버 추가
- 힌트 기능: AI 추천 수 표시
- 리플레이: moveHistory 기반 재생
- 테마: 라이트/다크/네온
- 추가 게임: 체스, 체커스, 고무줄 게임 등

---

## 13. 리스크 및 대응

| 리스크 | 대응 |
|---|---|
| 오델로 AI가 느림 | alpha-beta + 평가 함수 최적화, depth 제한 |
| 모바일 터치 입력 오류 | Phaser input hit area 명확화 |
| 게임별 규칙 혼재 | engine 인터페이스 엄격 분리 |
| AI 난이도 불균형 | 난이도별 depth/랜덤성 조정 |

---

## 14. 완료 기준

- 3개 게임 모두 플레이 가능
- 1P/2P 모드 정상 동작
- 승패/무승부 판정 정확
- Undo/Restart/Menu 동작
- 모바일/데스크톱에서 레이아웃 정상
- 핵심 규칙 단위 테스트 통과