# SEO/GEO 전역 감사

목표는 notion-as-blog의 검색 발견·색인·AI 검색 인용을 방해하는 문제를 찾는 것이다. 애플리케이션 코드는 수정하지 않았다.

감사는 2026-12-01에 시작해 12-02 KST에 정리했다. 증거 디렉터리는 시작 날짜를 사용한다.

## 범위와 증거

- 현재 로컬 소스의 전체 페이지 라우트, 공통 메타데이터, robots, sitemap, RSS, 구조화 데이터, Notion 매핑·렌더러, 내부 링크와 페이지네이션을 읽었다.
- `https://notion-as-blog.vercel.app`의 공개 사이트맵 전체와 검색·페이지네이션·없는 URL을 HTTP GET으로 확인했다. 계정·Notion 데이터·배포 설정을 변경하지 않았다.
- [수집 결과](../../artifacts/seo-geo-2026-12-01/crawl.json)와 [재실행 스크립트](../../artifacts/seo-geo-2026-12-01/crawl.py)를 보관했다. 실행은 `python3 artifacts/seo-geo-2026-12-01/crawl.py`.
- 배포 사이트는 이전 배포다. 로컬의 미커밋 보안·의존성·동작 변경이 배포되었다고 판단하지 않았다.
- 실제 Google/Bing 색인 상태, Search Console, AI 서비스의 인용 빈도, CDN/WAF의 실제 봇 IP 허용 여부, Core Web Vitals 실사용 데이터는 확인하지 않았다. HTTP 성공은 색인이나 인용 성공을 뜻하지 않는다.
- 이번 작업은 코드 변경 없는 조사다. throughput checkpoint: n/a, read-only investigation.

## 우선순위가 높은 발견

### 1. 목록 쿼리 페이지네이션의 서버 응답과 URL이 불일치한다

확정된 코드 경로와 배포 응답 문제다. `src/hooks/useQueryString.tsx`는 초기 쿼리를 빈 문자열로 두고 effect에서 동기화한다. `useFeedPagination.ts`는 그 값으로 페이지와 태그를 고른다. 카테고리·태그·저자 목록의 SSR은 쿼리가 붙어도 첫 페이지다. 메타데이터도 쿼리를 받지 않아 기본 목록 URL을 canonical로 쓴다.

실제 `/category/development?page=2`는 200, index/follow, 기본 카테고리 canonical이며 첫 페이지와 같은 카드 본문을 반환했다. 현재 이 카테고리는 두 번째 페이지 분량이 없으므로 이 요청은 범위 밖 페이지 처리 문제도 보여 준다. 게시물이 늘었을 때 유효한 두 번째 페이지 내용이 SSR에서 누락되는 것은 코드에서 확인되는 조건부 영향이다.

권고는 서버에서 page/tag를 해석해 내용과 메타데이터를 일치시키는 것이다. 유효한 다음 페이지는 자체 canonical을 사용하고, 잘못된 페이지는 404 또는 정규 URL 리다이렉트로 처리한다. 필터 조합의 색인 정책은 페이지네이션과 분리한다. Google은 각 페이지네이션 URL에 자체 canonical을 권장한다.

### 2. Notion 내부 링크가 공개 사이트의 탐색 링크로 보존되지 않는다

`src/components/detail/NotionBlockRenderer.tsx`의 `LinkToPageBlock`은 대상 ID를 읽지만 `<a>` 없이 안내 문자열만 출력한다. `child_page`는 출력하지 않는다. `RichText.tsx`는 같은 사이트 URL만 내부 링크로 바꾸고 Notion 페이지 ID를 공개 slug로 매핑하지 않는다.

해당 블록이나 Notion 링크를 사용하는 콘텐츠에서는 독자와 크롤러의 문서 간 이동이 끊긴다. 모든 현재 문서가 끊겼다는 의미는 아니다. 공개 콘텐츠 ID→slug 매핑으로 링크를 만들되 Private/Draft/PublicOnDetail을 자동 노출하는 링크 생성은 피해야 한다. 공개 목록과 같은 노출 정책을 적용하는 것이 안전하다.

### 3. 배포된 문서에 실행 불가능하거나 현재 소스와 다른 설명이 있다

실제 `/quick-start`의 코드 텍스트가 `git clone GitHub Repository.git`이다. 그대로 실행할 수 있는 저장소 URL로 교체해야 한다.

`/configure-notion-posts-database`는 알 수 없는 type이 Post로 대체된다고 설명한다. 현재 `mapNotionPage.ts`는 비어 있지 않은 잘못된 enum이면 예외를 던진다. 같은 문서는 category를 권장 필드로 분류하지만 공개 Post 매핑은 category를 필수로 요구한다.

`/self-hosting-guide`는 Docker build args로 Notion 설정을 받는다고 설명한다. 현재 로컬 Dockerfile은 앞선 보안 작업으로 BuildKit secret을 사용하므로 코드 배포와 함께 Notion 문서도 갱신해야 한다. 이 항목은 배포와 로컬의 버전 차이다.

`/publishing-workflow-in-notion`은 Draft 작성 후 로컬/프리뷰 배포에서 확인하는 흐름을 제시하지만 기본 코드의 detail selector는 Draft를 허용하지 않는다. 별도 편집자 프리뷰가 없으면 이 절차는 성립하지 않는다. PublicOnDetail은 인증 없는 링크 공개이며 비공개 프리뷰로 안내하지 않아야 한다.

GEO에서 인용할 원문 자체가 틀리면 메타데이터를 추가해도 해결되지 않는다. Notion 원문을 실제 동작과 함께 수정할 우선순위가 높다. 이번 감사에서는 원문을 수정하지 않았다.

### 4. slug의 URL 유효성·중복·예약 경로 검증이 없다

`mapNotionPage.ts`는 slug 원문을 그대로 반환한다. 카탈로그에는 중복 검증이 없고 detail 조회는 첫 일치 항목을 고른다. sitemap과 canonical은 문자열로 연결한다.

따라서 `a/b`, `a?b`, `a#b`, 중복 slug, `search` 같은 예약 경로를 입력하면 라우팅과 canonical/사이트맵이 불일치하거나 다른 페이지를 가리킨다. 이는 입력에 따른 재현 가능한 코드 위험이며 현재 배포 사이트맵에서 잘못된 slug를 발견한 것은 아니다. 단일 경로 세그먼트 검증, 예약 경로 충돌 검사, 공개·직접접근 콘텐츠 간 중복 검사를 매핑/카탈로그 경계에 둬야 한다.

## 중간 우선순위

| 발견 | 근거와 영향 | 권고 |
| --- | --- | --- |
| 일반 Page도 BlogPosting으로 선언 | `[slug]/page.tsx`는 Public 여부만 검사해 PostJsonLd를 호출한다. Page는 날짜·저자가 필수가 아니므로 빈 datePublished/Person name도 만들 수 있다. `/about` 전용 라우트는 예외다. | Post와 Page를 구분해 BlogPosting과 WebPage를 출력한다. 실제 글 성격에 맞게 선언한다. |
| 저자 fallback이 여러 사람을 한 사람으로 합침 | `PostJsonLd.tsx`는 프로필이 없으면 `[{name: post.author}]`를 만든다. `A, B`는 한 Person이 된다. 저자가 없으면 빈 이름이다. 프로필이 있어도 사이트/GitHub가 없으면 내부 저자 페이지 URL을 사용하지 않는다. | 원본 저자 배열 또는 People ID를 유지하고 개별 Person을 만든다. 확인된 내부 저자 URL과 일관된 식별자를 사용한다. 없는 저자는 꾸며 넣지 않는다. |
| About의 공유 메타데이터가 홈을 가리킴 | 배포 `/about` canonical은 `/about`인데 og:url은 홈이다. 제목·설명도 root OG/Twitter를 상속한다. `about/page.tsx`가 공유 메타데이터를 지정하지 않는다. | About 전용 OG/Twitter 제목·설명·URL을 지정한다. |
| 이미지 대체 텍스트가 `notion image`가 됨 | `deriveImageAlt`는 변환된 proxy URL의 파일명을 추출한다. 캡션 없는 Notion 업로드 이미지의 `/api/notion-image?...`에서 `notion image`가 나온다. | 원본 캡션/설명을 우선하고 proxy 경로를 설명으로 쓰지 않는다. 장식 이미지와 의미 있는 이미지의 입력 정책을 구분한다. |
| Mermaid 내용이 SSR에서 비어 있음 | `MermaidRenderer.tsx`는 초기 svg=null일 때 빈 div를 출력한다. 오류 때만 코드 fallback이 나온다. | 서버 HTML에 도표의 설명 또는 텍스트 fallback을 남겨 JS 없는 독자와 수집기도 내용을 이해하게 한다. |
| 빈 카테고리도 sitemap/index 대상 | `sitemap.ts`는 구성된 모든 카테고리를 추가하고 category metadata는 게시물 수를 보지 않는다. 현재 배포 카테고리는 모두 콘텐츠가 있다. | 빈 카테고리는 목록과 sitemap에서 제외하거나 명시적으로 noindex 처리한다. |
| 발행·수정일 의미 불일치 가능성 | 배포 welcome 글은 datePublished=`2026-05-29`, dateModified=`2026-05-28T16:25:00.000Z`. 발행일은 날짜만 있고 수정일은 UTC다. 두 값의 시간대·편집 정책이 명확하지 않다. | 실제 발행 시간대/시각과 의미 있는 수정 시점을 정하고 Notion 원문을 정리한다. 무조건 현재 날짜로 덮어쓰지 않는다. |

## 낮은 우선순위와 정책 선택

- `/page/2`는 실제 두 번째 글 목록을 SSR하고 자체 canonical도 있지만 `noindex, follow`다. 의도된 아카이브 색인 제외일 수 있으므로 즉시 버그로 단정하지 않는다. 오래된 글의 발견은 sitemap으로도 보완된다. 아카이브 자체의 검색 유입을 원하면 정책을 재검토한다.
- 검색·404는 홈 canonical을 상속한다. 이미 noindex이고 없는 페이지는 실제 404라 심각한 색인 문제로 보지 않는다. 부정확한 대표 URL은 제거하거나 별도로 지정할 수 있다.
- JSON-LD의 업로드 이미지/아바타는 상대 proxy 경로가 들어갈 수 있다. HTML metadataBase는 수동 JSON-LD를 변환하지 않는다. 소비자 간 해석 차이를 줄이도록 절대 URL로 정규화하는 편이 좋다. 상대 URL이 무조건 파싱 실패한다는 주장은 하지 않는다.
- `og:locale`에 HTML 언어 값 `en`을 그대로 사용한다. OG용 지역 형식을 별도로 설정할 수 있다. 실제 타깃 지역을 확인하지 않고 en_US로 강제할 필요는 없다.
- RSS는 summary만 본문으로 내보내고 build 시각을 feed updated로 사용한다. 전문 RSS는 선택 사항이다. updated를 실제 콘텐츠 최신 수정일에 맞추면 의미가 정확해진다.
- 목차와 중복 heading ID 보정은 클라이언트에서 생성된다. 본문 heading 자체는 SSR된다. 중복 제목의 안정적인 인용 anchor가 필요하면 서버에서 고유 ID를 생성하는 개선이 가능하다.
- Schema SearchAction이나 meta keywords를 추가하는 작업은 이번 감사의 우선순위가 아니다. 구조화 데이터 양을 늘리는 것보다 사실과 일치하는 데이터가 중요하다.

## 정상 확인

- 배포 사이트맵의 공개 URL은 모두 HTTP 200이었다. 각 페이지의 HTML에는 h1과 페이지 canonical이 있었다. About 공유 메타데이터 불일치는 별도 기재했다.
- robots.txt는 200이며 일반 페이지를 허용하고 `/api/`를 막되 `/api/notion-image`를 허용한다. 더 긴 Allow 규칙으로 이미지 경로가 접근 가능한 구조다.
- 일반 공개 글의 제목·본문·표·목록·코드·heading은 서버 HTML에서 읽힌다. TypewriterTitle은 SSR에서 전체 제목을 출력한다. AnimatedReveal도 서버 HTML에서 본문을 숨기지 않는다.
- JSON-LD는 파싱 가능한 JSON이며 특수 문자를 escape한다. 일반 글에 BlogPosting과 BreadcrumbList를 제공한다.
- 검색은 noindex이고 없는 slug는 실제 404다.
- PublicOnDetail은 현재 소스에서 목록·RSS·sitemap 제외, detail noindex/nofollow, Article JSON-LD 제외다. 앞선 로컬 fixture 검증도 통과했다. 이번 공개 크롤에서는 비공개 링크를 추측하거나 라이브 상태 변경 실험을 하지 않았다.
- OAI-SearchBot은 현재 wildcard robots 규칙상 일반 페이지를 읽을 수 있다. GPTBot 학습 수집도 별도 차단하지 않은 상태다. 검색 노출과 학습 허용은 다른 정책이므로 검색 최적화를 이유로 학습 허용을 자동 변경하지 않는다.

## GEO 권고와 확인하지 못한 항목

우선순위는 원문 정확성, 서버에서 읽히는 내용과 링크, 저자·프로젝트 식별 정보, 신뢰할 수 있는 날짜다. 질문별 답변, 실행 가능한 예제, 적용 버전, 제한 조건을 해당 문서에 명시하는 편이 이 사이트의 기술 문서 목적에 맞는다. 임의 FAQ나 가짜 저자·후기를 생성하지 않는다.

Google의 AI 검색은 기존 SEO 원칙을 사용하며 특별한 AI schema나 파일을 필수로 요구하지 않는다. 따라서 llms.txt가 없다는 이유로 실패 판정하지 않았다. 문서 탐색 편의를 위한 선택 기능으로는 검토할 수 있지만 순위·인용 증가를 보장하지 않는다.

검색 등록 상태는 Search Console/Bing Webmaster 자료가 필요하다. 실제 AI 봇 접근은 서버/CDN 로그와 제공자 IP 범위로 확인해야 한다. 이번 일반 HTTP 요청 결과만으로 WAF 통과를 입증할 수 없다. 성능은 Lighthouse 점수나 Core Web Vitals를 측정하지 않았으며 이전 기능 테스트를 성능 증거로 사용하지 않았다.

## 권고 작업 순서

1. 목록 SSR·canonical·잘못된 page 처리와 slug 검증을 정리한다.
2. 공개 Notion 내부 링크를 복원한다.
3. Page/Post schema, 저자, About 공유 메타데이터, 이미지 alt, Mermaid fallback을 고친다.
4. Notion 문서의 실제 명령·필수 필드·프리뷰·Docker 절차를 현행 코드에 맞춘다.
5. 배포 후 실제 봇 접근, 검색 등록, 성능과 인용 변화를 확인한다.

## 판단 기준

- [Google AI features and your website](https://developers.google.com/search/docs/appearance/ai-features)
- [Google pagination best practices](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading)
- [Google canonical URL guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [OpenAI crawler roles and robots controls](https://developers.openai.com/api/docs/bots)

적용한 go 원칙은 **Prove It Works**다. 코드 추정과 실제 배포 HTTP 관측을 구분하고 원응답에서 추출한 증거를 보관했다. 점수나 검색 순위 개선률은 산정하지 않았다.
