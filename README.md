# focustrack — 딥워크 세션 & 집중도 분석

> 집중 세션을 타이머로 기록하고, 카테고리별 집중도 점수와 통계를 분석합니다.

## Features

- **세션 타이머** — 딥워크·학습·회의 등 카테고리 선택 후 목표 시간 설정, 실시간 타이머 진행
- **집중도 점수** — 목표 달성율과 카테고리 가중치 기반으로 자동 산출 (0–100점)
- **대시보드 통계** — 오늘 / 이번 주 집중 시간, 평균 집중도, 총 세션 수 한눈에 확인
- **세션 히스토리** — 최근 20개 세션을 카테고리·소요 시간·집중도 점수와 함께 표시

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| UI | Tailwind CSS |
| Database | SQLite via better-sqlite3 + Drizzle ORM |

## Getting Started

### Prerequisites

- Node.js 18+

### Installation

```bash
npm install
cp .env.example .env.local
```

### Usage

```bash
npm run dev      # Development server on http://localhost:3000
npm run build    # Production build
npm start        # Production server
```

## Screenshots

> _스크린샷 추가 예정_

## License

MIT
