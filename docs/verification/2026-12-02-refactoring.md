# 동작을 유지한 리팩토링

목표는 중복 로직, 미사용 코드, 불필요한 계산과 호출을 줄이면서 기존 공개범위·SEO·화면 동작을 유지하는 것이다. 앞선 보안·SEO 변경을 보존했다.

## 정리한 구조

- `selectAccessibleContent`가 Post 우선, 다음 Page라는 조회 규칙을 한곳에서 정의한다. 글 metadata, OG 이미지, 본문, About metadata가 같은 selector를 사용한다.
- About metadata는 카탈로그의 제목·설명·상태만 읽는다. 이전에는 이를 위해 본문 블록 전체와 북마크 OG까지 조회했다. 본문 페이지의 정상 상세 조회는 유지했다.
- category/tag/series/author 각각에 작은 로컬 데이터 로더를 두어 metadata와 화면의 선택·검증·URL·설명 로직을 공유한다. 서로 다른 정책을 가진 라우트를 하나의 범용 프레임워크로 합치지 않았다.
- 본문 단어 수를 한 번 계산해 읽기 시간에도 사용한다.
- `getContentAuthors`, `findAccessibleContent` 등의 중복·전달 전용 함수를 제거했다.
- 테마 setter는 모듈 범위의 안정적인 함수를 직접 반환한다. 동일 함수를 다시 감싸던 useCallback을 제거했다.
- 외부 참조가 없는 내부 URL/slug/이미지 경로/타입/테마 헬퍼의 export를 제거했다. 내부에서 사용되는 구현은 유지했다.
- 호출자가 없는 `BreadcrumbEllipsis`와 PostCard의 readingTime prop·표시 분기를 제거했다. 상세 글의 읽기 시간은 유지했다.
- 수정한 라우트의 들여쓰기를 맞추고 CLAUDE.md의 공개 유틸 설명을 갱신했다.

## 유지한 경계

Next 라우트 엔트리, dynamic import, 테스트와 옵션 기능의 사용처를 확인했다. lib/hooks에는 통째로 지울 명확한 미사용 모듈이 없었다. 선택적 작성자 조회의 실패 처리, 공통 feed 데이터 로더, 브랜드 설정·번역·옵션 기능은 유지했다.

캐시 기간, 상태별 공개 정책, 정렬, 페이지네이션 규칙, 본문 내용, 스타일 토큰은 바꾸지 않았다. 새로운 의존성은 추가하지 않았다. About 호출 경로에서 불필요한 작업을 제거했지만 실제 서비스의 속도 개선률은 측정하지 않았다.

## 동작 고정과 검증

- lookup 테스트를 이전 검색 표현식에 먼저 실행한 뒤 공유 selector로 바꿔 다시 실행했다. Post/Page와 Public/PublicOnDetail/Draft/Private, 없는 slug, Post 우선순위, 입력 불변성을 확인한다.
- 목록 상태 테스트도 변경 전후 통과했다.
- `npm test`의 60개 케이스, lint, 타입 검사, 프로덕션 빌드, diff 공백 검사 통과.
- 최종 run `2026-12-01T15-19-20-Z-f051516f`, build `JBIJxEVeQ7N1wCnhaBwNz`, Next 16.4.6. 실행 ID는 UTC이며 작업 날짜는 12-02 KST다.
- source hash `a3ad383c4b4589f4d0b87d0f2fb5e2dd511cfe011a3d263bcf91e22ef2213be7`.
- [리팩토링 전 결과](../../artifacts/refactor-2026-12-02/before/results.json), [리팩토링 후 결과](../../artifacts/refactor-2026-12-02/after/results.json), [RGBA 비교](../../artifacts/refactor-2026-12-02/comparison.json)를 보관했다. 비교 스크립트도 같은 폴더에 있다.
- 네 종류 아카이브의 JS 없는 page 2, canonical, 404, noindex, Page/Article schema, 저자, About, public-only 링크, Mermaid fallback, 클릭·새로고침을 실제 브라우저에서 검증했다.
- 검색·읽기·탐색·테마·공개범위 journey를 실행했다. Aside 우선 시도 기록과 기능/API 또는 캡처 반출 제한에 따른 Playwright 대체 이유를 run 디렉터리에 보관했다.

## 독립 검토와 화면 차이

기능·시각 독립 검토 모두 최종 빌드에 대해 PASS였다. 모든 24개 화면을 열어 검토했다. 21개는 RGBA가 정확히 같았고 글 화면 3개는 AnimatedReveal 전환이 완전히 끝나기 전 캡처된 차이였다.

추가 캡처는 opacity 1, translate 0과 진행 중 애니메이션 종료를 확인했다. light 768은 추가 캡처가 after와 일치하고 before에 미세한 fade가 남아 있었다. light 1280과 dark 768은 추가 캡처가 before와 일치하고 after에 전환 꼬리가 남아 있었다. [종료 상태 캡처](../../artifacts/refactor-2026-12-02/settled/)를 별도로 저장했다. 과거 baseline이나 원래 비교 결과를 새 이미지로 덮어쓰지 않았다. 픽셀 수는 이미지 차이 진단 값이며 성능 지표가 아니다.

기존 자동 캡처의 opacity > 0.99 조건은 완전한 애니메이션 종료를 보장하지 않는다. 이번 동등성 판단은 추가 종료 상태 캡처와 코드·독립 시각 검토를 함께 사용했다.

적용한 **Laziness Protocol**은 작은 로컬 로더와 삭제 중심 변경을 선택하게 했다. **Minimize Reader Load**는 같은 조회·검증 결정을 한곳에 두고 전달 전용 함수를 없애는 기준으로 사용했다. **Prove It Works**에 따라 테스트 외에도 실제 빌드와 변경 전후 화면을 확인했다.

앱 배포·커밋·푸시는 수행하지 않았다.
