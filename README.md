# shadcn Dashboard Maker

shadcn/ui가 제공하는 컴포넌트와 차트 블록만으로 대시보드를 조립해 보는 시뮬레이터입니다.
27인치 FHD(1920×1080) 아트보드 위에 위젯을 끌어다 놓고, 속성을 편집하고, JSON으로 저장하거나 불러올 수 있습니다.
위젯 본체는 `npx shadcn@latest add`로 설치한 코드이며, 직접 만든 것은 위젯 등록부와 편집기뿐입니다.

![screenshot](docs/screenshot.png)

## 기능

- **아트보드**: 폭 1920 고정, 높이는 1080에서 최대 10800까지 늘릴 수 있는 캔버스(선택이 없을 때 패널의 Canvas 섹션: 프리셋, 직접 입력, +1080px, Fit to content, 하단 가장자리 드래그). 높이가 늘어나면 편집 화면과 Present 모드가 세로로 스크롤되고, 1080px마다 점선으로 폴드를 표시합니다. 화면 너비에 맞추는 Fit과 25–200% 수동 줌을 지원합니다. 격자 표시와 8px 스냅을 켜고 끌 수 있습니다.
- **팔레트**: 검색 가능하고 카테고리를 접을 수 있는 위젯 목록(아이콘 포함). 드래그해서 아트보드에 놓거나, 클릭(또는 Enter)하면 가운데에 추가됩니다.
- **편집**: 이동(드래그), 크기 조절(8방향 핸들), 선택, 삭제(Delete), 복제(Ctrl/⌘+D), 방향키 이동(Shift는 10px), 레이어 순서(`[` `]`, 맨 앞/뒤 버튼).
- **인스펙터**: X/Y/W/H 숫자 입력(드래그와 양방향 동기화), 위젯별 텍스트·변형(variant/size) 속성, 배경/글자/테두리 색, 차트 시리즈 색(`chart-1..5`), 외형(투명도, 모서리 radius, 패딩, shadcn shadow 단계 xs–xl), 아트보드 기준 정렬(좌/가운데/우/상/중/하). 색은 컬러 피커, hex 입력, 테마 토큰 스와치로 고를 수 있습니다. 텍스트 위젯은 더블클릭으로 바로 편집합니다.
- **테마 패널**: 선택된 위젯이 없을 때 표시. 프리셋 12종(shadcn 공식 neutral/stone/zinc/gray/slate + 컬러 blue/green/orange/rose/violet/yellow/red)을 원클릭으로 적용하고, Light/Dark 토큰과 radius를 실시간으로 바꿉니다. 기본값은 blue 프리셋입니다.
- **미리보기**: 켜면 위젯 내부(탭, 스위치, 차트 툴팁 등)가 실제로 동작합니다.
- **프레젠테이션**: 툴바의 Present 버튼 또는 F / Ctrl·⌘+Enter로 편집 화면 없이 전체 화면 보기(위젯은 상호작용 가능). Esc로 종료합니다. `#present` 주소로 바로 열 수 있습니다.
- **저장**: 레이아웃은 localStorage에 자동 저장(실패해도 편집은 계속됨). Export/Import(JSON), Reset, Undo/Redo(Ctrl/⌘+Z, Shift+Ctrl/⌘+Z).

## 포함된 위젯 (82종)

| 카테고리 | 위젯 |
|---|---|
| Charts (37) | Area, Bar, Line, Pie, Radar, Radial, Tooltip 계열 shadcn 차트 블록 (아래 목록) |
| Cards / KPI (5) | Stat card, Progress card, Text card, Card (header/content/footer), Carousel |
| Data (11) | Table, Data table (checkbox + badge + pagination), Badge, Progress, Avatar, Alert, Skeleton, Spinner, Empty, Item, Scroll list |
| Inputs / Controls (18) | Button, Button group, Input, Input group, Textarea, Field, Select, Switch, Checkbox, Radio group, Toggle, Toggle group, Tabs, Calendar, Slider, Pagination, Tooltip (preview), Hover card (preview) |
| Layout / Typography (11) | Heading, Paragraph, List, Separator, Breadcrumb, Kbd, Navigation menu, Menubar, Accordion, Aspect ratio, Sidebar nav |

차트 variant 목록: Area (default, gradient, stacked, step, interactive, linear, legend), Bar (default, horizontal, stacked, labels, mixed, negative), Line (default, dots, multiple, step, linear), Pie (donut, labels, stacked, interactive, legend), Radar (default, dots, multiple, grid fill, legend), Radial (simple, stacked, text, shape, grid), Tooltip (default, advanced, icons, indicator line).

## 로컬 개발

```bash
npm install
npm run dev        # 개발 서버
npm run build      # 타입 체크 + 프로덕션 빌드 (dist/)
npm run preview    # 빌드 결과 미리보기
```

shadcn 컴포넌트를 추가하려면 `npx shadcn@latest add <name>`을 사용합니다. 차트 블록은 `components.json`의 스타일 `new-york-v4`에서만 제공됩니다.

## 구조

- `src/widgets/registry.tsx`: 위젯 등록부. 타입 → 라벨, 카테고리, 기본 크기, 기본 속성, 편집 가능한 필드 스키마, 컴포넌트.
- `src/widgets/charts.tsx`, `src/widgets/basic.tsx`: 위젯 정의와 래퍼. 차트 위젯 37종은 `src/charts/presets.ts`의 프리셋이며, 공용 렌더러 `src/charts/ChartBlock.tsx`(shadcn `ChartContainer`/`ChartTooltip`/`ChartLegend` + Recharts)가 그립니다.
- `src/charts/settings.ts`: 차트 설정 모델(데이터, 축, 막대/선/영역/파이/레이더/방사 옵션, 타이포그래피). 위젯 인스턴스의 `chart` 필드로 저장되어 실행 취소, 자동 저장, Export/Import에 함께 담깁니다. 이전 형식 레이아웃은 불러올 때 기본값으로 채워집니다.
- `src/components/editor/ChartInspector.tsx`: 차트 인스펙터(접을 수 있는 Text, Data, Series, X/Y axis, Layout & style, Labels & legend, Typography 섹션).
- `src/widgets/frame-style.ts`: 위젯 색 속성을 프레임의 CSS 변수(`--card`, `--border`, `--chart-N`)로 매핑합니다.
- `src/store/dashboard.ts`: zustand 상태, 실행 취소/다시 실행, 저장/검증.
- `src/components/editor/`: 캔버스, 팔레트, 인스펙터, 툴바.

## 배포 (GitHub Pages)

`main` 브랜치에 push하면 `.github/workflows/deploy.yml`이 실행됩니다. 빌드 시 `VITE_BASE=/<저장소 이름>/`을 설정하므로 `/shadcn-maker/` 경로에서 동작합니다. 저장소 설정에서 Pages의 소스를 "GitHub Actions"로 지정해야 합니다.

## 알려진 한계

- 위젯 내용은 샘플 데이터입니다. 차트는 데이터 표에서 값, 포인트 수(3–60), X 단위, 시리즈 수(1–5)를 편집하고 무작위/추세/계절 생성을 할 수 있지만, 표·카드의 데이터는 여전히 편집할 수 없습니다(표의 행만 텍스트로 편집 가능).
- 편집 모드에서는 위젯 위에 드래그용 오버레이가 있어 내부 상호작용이 막힙니다. 상호작용이 필요하면 Preview를 켜세요.
- 차트 푸터 문구는 위젯마다 편집할 수 있지만 기본값은 원본 블록의 문구(예: "Trending up by 5.2%")입니다.
- 모바일 화면에서의 편집은 지원하지 않습니다(데스크톱 전용).
