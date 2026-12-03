# 웹 보드게임 통합 프로그램 구현 계획

> 설계서: `docs/board-games-web-design.md`  
> 작성일: 2026-12-03

## 0. 목표 요약

틱택토 / 커넥트4 / 오델로를 하나의 Vite + TypeScript + Phaser 4 웹앱으로 구현한다.  
공통 `GameEngine` 인터페이스와 `GameSession` 스토어를 중심으로 규칙 엔진과 AI를 게임별 모듈로 분리하고, 반응형 보드 UI와 localStorage 저장을 제공한다.

## 1. 기술 스택 (확정)

- 렌더링: Phaser 4.2.x (2D, Canvas/WebGL)
- 언어: TypeScript 5.x (strict)
- 빌드: Vite 6.x
- 테스트: Vitest (규칙/AI 단위), Playwright (E2E, 선택)
- 저장: localStorage
- 패키지 매니저: npm

## 2. 디렉터리 구조

```
board-games1/
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  src/
    main.ts
    style.css
    core/
      Player.ts
      Move.ts
      GameState.ts
      GameType.ts
      GameEngine.ts
      GameSession.ts
      AIPlayer.ts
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
    game/
      GameShellScene.ts
      BoardRenderer.ts
      InputController.ts
      MenuOverlay.ts
    ui/
      ScoreBoard.ts
      DifficultySelector.ts
      ResultPopup.ts
    storage/
      LocalStorageStore.ts
  tests/
    tictactoe.test.ts
    connect4.test.ts
    reversi.test.ts
  docs/
    board-games-web-design.md
    IMPLEMENTATION_PLAN.md
    UPDATELOG.md (프로젝트 루트)
```

## 3. 구현 단계 (Phases)

### Phase 1 — 프로젝트 스캐폴딩
1. `npm create vite@latest` (vanilla-ts) 기반 초기화
2. Phaser 4, Vitest, TypeScript strict 설정
3. `src/main.ts`에서 Phaser 게임 인스턴스 부팅
4. 기본 씬(`BootScene`, `GameShellScene`) 골격

**완료 기준**: `npm run dev`로 빈 캔버스가 뜨고, `npm run build` 성공.

### Phase 2 — 코어 인터페이스 & 세션
1. `core/*` 타입/인터페이스 정의 (Player, Move, GameState, GameEngine, AIPlayer)
2. `GameSession` 싱글턴: 현재 엔진, 상태, 모드, 난이도, 점수, undo 스택
3. `LocalStorageStore`: settings/scores/lastSession 읽기/쓰기

**완료 기준**: 타입 컴파일 통과, 세션 단위 테스트.

### Phase 3 — 틱택토
1. `TicTacToeRules`: 3x3, legal moves, apply, win/draw 판정, evaluate
2. `TicTacToeAI`: minimax depth 9, 난이도별 depth/랜덤성
3. 보드 렌더/클릭 연결
4. Undo/Restart/Menu

**완료 기준**: 1P/2P 플레이, AI 방어 수 선택 테스트 통과.

### Phase 4 — 커넥트4
1. `Connect4Rules`: 6x7, 열 선택→중력, 4연결 판정, evaluate(중앙 선호)
2. `Connect4AI`: alpha-beta depth 6~8
3. 열 클릭 입력(상단/열 영역)

**완료 기준**: 중력/승리 판정, AI 4연결 차단.

### Phase 5 — 오델로
1. `ReversiRules`: 8x8, legal moves(뒤집기 가능), apply(뒤집기), pass 처리, 종료, evaluate(코너/가장자리/이동수/말수)
2. `ReversiAI`: alpha-beta + 위치 가중치
3. 패스 자동 처리, 양쪽 종료

**완료 기준**: 뒤집기/패스/종료 테스트 통과.

### Phase 6 — 공통 UI/UX
1. 메인 메뉴 오버레이 (게임/모드/난이도)
2. ScoreBoard, DifficultySelector, ResultPopup
3. 반응형 레이아웃 (보드 정사각형, 셀 크기 계산)
4. 시각 피드백: 현재 플레이어 색, 마지막 수 하이라이트, 승리 라인 강조, 잘못된 입력 흔들기

### Phase 7 — 저장/마무리
1. localStorage 연동 (설정/점수/이어하기)
2. 모바일 터치 hit area 정리
3. AI 난이도 튜닝
4. 문서/UPDATELOG 갱신

## 4. 핵심 인터페이스 (TypeScript)

```ts
// core/Player.ts
export type Player = 'P1' | 'P2';

// core/Move.ts
export interface Move { x: number; y: number; player: Player; }

// core/GameState.ts
export interface GameState {
  board: (Player | null)[][];
  currentPlayer: Player;
  status: 'playing' | 'win' | 'draw';
  winner: Player | null;
  moveHistory: Move[];
}

// core/GameEngine.ts
export interface GameEngine {
  readonly type: 'tictactoe' | 'connect4' | 'reversi';
  createInitialState(): GameState;
  getLegalMoves(state: GameState): Move[];
  applyMove(state: GameState, move: Move): GameState;
  checkStatus(state: GameState): GameState;
  evaluate(state: GameState, player: Player): number;
}

// core/AIPlayer.ts
export interface AIPlayer {
  chooseMove(state: GameState, engine: GameEngine): Move | null;
}
```

## 5. AI 난이도 매핑

| 난이도 | TicTacToe depth | Connect4 depth | Reversi depth |
|---|---|---|---|
| Easy | 1 (랜덤 30%) | 2 | 2 |
| Normal | 4 | 5 | 4 |
| Hard | 9 | 7 | 6 |

Easy는 최적 수에 일정 확률로 랜덤 수를 섞어 난이도를 낮춘다.

## 6. 반응형 보드 계산

```
cellSize = floor(min(availW, availH) / max(rows, cols))
boardW = cols * cellSize
boardH = rows * cellSize
offsetX = (canvasW - boardW) / 2
offsetY = (canvasH - boardH) / 2
```

Phaser `Scale.FIT` + 커스텀 리사이즈 핸들러로 재계산.

## 7. localStorage 키

- `boardgames.settings` : `{ volume, theme, lastGame }`
- `boardgames.scores` : `{ [game]: { p1Wins, p2Wins, draws } }`
- `boardgames.lastSession` : 직렬화된 GameState + 메타 (선택)

## 8. 테스트 계획

- Vitest 단위: 각 Rules의 legal moves, win/draw, gravity, flip, pass
- AI: TTT 필승/방어, C4 차단, Reversi 코너 선호
- E2E (선택): 메뉴→대국→결과→재시작, 모바일 클릭

## 9. 빌드/실행 명령

```
npm install
npm run dev        # 개발 서버
npm run build      # 프로덕션 빌드
npm run preview    # 빌드 미리보기
npm run test       # vitest
```

## 10. 리스크 & 대응

- Phaser 4 API 변동: 공식 예제 기반으로 최소 API 사용, 씬/그래픽/입력만 사용
- 오델로 AI 성능: depth 제한 + alpha-beta + move ordering
- 모바일 터치: hit area를 셀 전체로, pointerdown 이벤트 사용

## 11. 완료 기준 (설계서 14절과 동일)

- 3개 게임 플레이 가능
- 1P/2P 모드 정상
- 승패/무승부 정확
- Undo/Restart/Menu 동작
- 모바일/데스크톱 레이아웃 정상
- 핵심 규칙 단위 테스트 통과
