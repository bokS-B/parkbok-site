# PARKBOK AdSense 사전 점검 — 2026-11-04

**11월 4일 측정 후속 변경**. 광고 미게재 단계에서 방문 통계 동의를 Google 광고 CMP와 분리한다. 모든 지역에서 같은 선택형 통계 창을 제공하고, 허용 전에 Google 태그를 로드하지 않는다. 이 변경은 유럽 광고 CMP의 실제 표시 검증을 완료한 것으로 간주하지 않는다. 아래 CMP 기록은 이전 배포의 검증 이력이며, 광고 개시 전 인증 CMP의 실제 표시·허용·거절·철회 검증을 다시 마쳐야 한다.

요청: 심사 대기 중 콘텐츠 부족·정책 위반 가능성을 점검하고 확인된 문제 수정.
기준: `fd2635dea` (공개 제품 빌드 `04ca4c995`). 브랜치 `codex/adsense-readiness`.
결론: 계정에 표시된 거절·정책 위반은 없다. 개인정보·측정 동작과 일부 가이드 문구를 수정했다. 이 점검은 Google의 승인 결정이나 법률 검토를 대체하지 않는다.

## 1. 계정에서 확인한 사실

| 확인 항목 | 2026-11-04 실제 표시 | 의미 |
|---|---|---|
| 사이트 승인 상태 | 준비 중 / 사이트의 광고 게재 가능 여부 검토 중 | 승인·거절 모두 아님 |
| 요청 기록 | 2026-10-23 01:20 KST | 심사 중에 사이트를 삭제·재신청하지 않음 |
| ads.txt | 승인됨 | 사이트 승인과 별개 |
| 정책 센터 | 현재 정책 위반 문제 없음 | 아직 전체 콘텐츠 심사 통과를 뜻하지 않음 |
| 자동 광고 | 사용 안 함 | 광고 게재를 새로 켜지 않음 |
| 유럽 규정 메시지 | 최초 점검에서는 미설정 → 사용자 추가 요청 후 PARKBOK 메시지 ‘게시됨’ 확인 | 계정 설정 완료, 사이트 코드 연결·지역 검증은 대기 |

최초 검수에서는 계정의 권한·지급·필터·광고 설정을 변경하지 않았다. 이후 사용자의 CMP 사전 설정 요청에 따라 아래 메시지를 작성·게시했다. 자동 광고를 켜거나 사이트 승인 요청을 다시 제출하지 않았다. 일반적인 우크라이나 관련 정책 공지를 사이트별 위반으로 세지 않았다.

## 2. 문제와 수정

| ID | 판정 | 확인된 문제 → 적용한 수정 |
|---|---|---|
| AD-01 | 해결 | 방문 즉시 GA 로드, 거절 선택 없음 → 기본적으로 차단하고 8개 언어의 동등한 허용·거절 버튼 제공. 허용 전에는 태그·동의 핑 모두 전송하지 않음. 도구 사용을 동의 조건으로 삼지 않음. |
| AD-02 | 해결 | GA `page_location`·`page_referrer`에 임의 쿼리가 포함됨을 테스트 문자열로 재현 → 페이지 주소는 origin+pathname, 유입 주소는 origin까지만 전달. 해시·임의 쿼리·유입 검색어 제외. 이후 도구 이벤트·히스토리 변화에도 적용. |
| AD-03 | 해결 | 로컬·프리뷰에도 광고 스크립트가 정적으로 삽입됨 → 광고 미게재인 현재 상태에 맞춰 스크립트 제거. 공식 지원 소유권 확인 메타 태그와 ads.txt는 유지. HEX 공유 JS의 URL에도 내용 해시를 붙여 캐시에 남은 예전 무조건 GA 로더의 재실행 방지. 심사 철회나 사이트 재등록 없음. |
| AD-04 | 해결 | 개인정보 안내에 동의 기능 없음으로 기재, 내부 방문·게임 저장 항목 누락 → 현재 동작, 180일 선택 유효기간, 철회와 쿠키 삭제, 내부 표식·게임 기록을 안내. 영어 요약 추가. |
| AD-05 | 해결 | HWP/HWPX를 모두 원본 페이지처럼 보여 준다고 읽힐 수 있는 가이드 → HWP 페이지 미리보기와 HWPX 본문·표 읽기 구분. PDF는 표시된 결과를 인쇄하는 방식이라고 안내. |
| AD-06 | 해결 | 맥 가이드에 한컴독스가 무료 체험 후 유료라고 단정, 모바일 편집을 유료로 단정 → 공식 무료·유료 요금제와 설치형 뷰어 안내를 인용하고 확인일 표시. 고정 가격·확인하지 않은 원본 재현·처리 속도 약속 제거. |
| AD-07 | 해결 | HWPX가 상대적으로 안전하다는 근거 없는 형식 비교 → 확장자만으로 안전성을 판정하지 않도록 수정. 다른 변환 사이트 대부분이 서버를 쓴다는 일괄 주장도 제거. |
| AD-08 | 해결 | 새 색 조합 글꼴이 이용약관의 오픈소스 목록에 없음 → Jua 파생 PB Pocket·OFL 원문 연결 추가. 원본 라이선스와 내보내기 고지는 기존에도 있었음. |

AD-01은 통계용 기본 동의 구현이다. **광고용 Google 인증 CMP로 주장하지 않는다.** 현재 광고 요청을 하지 않으므로 광고 동의 설정이 완료되지 않은 채 광고를 시작하지 않는다. Google은 해당 지역의 개인 맞춤 광고에 인증 CMP를 요구한다. [Google 동의 관리 요건](https://support.google.com/adsense/answer/13554116?hl=ko)

AD-03은 심사 연결을 끊는 조치가 아니다. Google은 코드 스니펫 외에도 ads.txt 또는 메타 태그를 통한 사이트 연결을 지원한다. [사이트 연결 방법](https://support.google.com/adsense/answer/7584263?hl=ko)

## 3. 콘텐츠·탐색 점검 범위와 한계

- [x] CONTENT-01 공개 서비스 URL은 일반 페이지 365개 + HEX 4,560개. 정적 본문·제목·원본 템플릿과 대표 도구의 실제 출력 동작을 함께 점검했다. 페이지 수를 콘텐츠 품질 점수로 환산하지 않는다.
- [x] CONTENT-02 HWP/PDF/이미지/색상/게임/가이드/텍스트의 HTML 4,889개에서 미치환 템플릿 0개, H1 누락·중복 0개. 별도로 공통 셸 검사 365페이지 통과. 모든 도구·모든 파일 형식의 품질을 전수 보증하는 검사는 아니다.
- [x] CONTENT-03 대표 도구는 실제 입력·결과·저장을 제공한다. 설명 글자 수만으로 콘텐츠 부족이라고 판정하지 않는다. 승인용 반복 문단이나 새 키워드 페이지를 대량 추가하지 않았다.
- [x] CONTENT-04 운영자·연락처·개인정보·약관·가이드로 연결되는 탐색을 확인했다. 배포 패키지는 생성 템플릿·테스트·검수 자료를 제외한다.
- [x] CONTENT-05 대표 화면·공개 문구에서 성인·혐오·도박 베팅·불법 배포·광고 클릭 유도는 발견하지 못했다. 사용자가 자기 브라우저에 입력하는 사적 내용까지 검사·업로드하지 않는다.
- [x] CONTENT-06 오픈소스 고지와 자체 일러스트·글꼴 고지를 확인했다. 오픈소스 사용 자체를 복제 콘텐츠로 판정하지 않았다.
- [x] CONTENT-07 빈 `.ad` 요소는 기존 CSS에서 숨겨지고 있었다. 빈 광고 자리 문제가 새로 발견됐다고 기록하지 않는다.

**남는 품질 위험:** HEX 4,560장은 계산 값·대비·배색·CSS를 제공하지만 구조가 매우 비슷하다. 유용성이 충분한지는 Google이 사이트 전체를 보고 판단한다. 현재 위반이나 거절 사유로 확인된 것은 아니다. 무조건 삭제·noindex하거나 설명 글만 불리지 않았다. 광고는 이 페이지를 포함한 전체 사이트에서 미게재 상태다. [사이트 준비 기준](https://support.google.com/adsense/answer/12176698?hl=ko), [게시자 콘텐츠·광고 배치 정책](https://support.google.com/adsense/answer/10502938?hl=ko)

사용자가 제거를 요청한 색 조합 FAQ·마스코트는 복원하지 않았다. 기존 팔레트 24세트·템플릿 3개·HTML/CSS 내보내기, CP1 문구와 검색 작업은 유지한다.

## 4. 검증

- [x] QA-01 Node 단위 테스트 193개, Python 테스트 9개 통과.
- [x] QA-02 1280×900·375×812 × 라이트·다크 × 핵심 8페이지 = 32화면: 가로 넘침 0, JS 예외 0.
- [x] QA-03 동의 UI 8개 언어 × 2개 폭: 허용·거절 버튼 실제 높이 44px, 잘림·가로 넘침 0. 한국어 라이트·다크 캡처 확인.
- [x] QA-04 운영 호스트에 로컬 응답을 연결해 실제 Google 태그 검증: 초기·저장된 거절 상태 Google 요청 0; 허용 시 실제 collect 생성; URL 테스트 문자열 미포함; 도구 실행→결과→다운로드 유지.
- [x] QA-05 철회 즉시 추가 요청 0, GA 쿠키 삭제. 다른 열린 탭에도 저장 이벤트로 거절 적용. 로컬에서는 저장된 허용이 있어도 Google 요청 0.
- [x] QA-06 HWP 2,322자·HWPX 테스트 본문 읽기·텍스트 저장, PDF 실제 6쪽 병합·ZIP 3개 분리·JPG→PDF 1쪽, 이미지 압축·목표 초과 경고, 여권 413×531px 출력·초과 경고, 미니게임·돌림판 정상.
- [x] QA-07 파일 처리 검사에서 업로드 요청 0. 새 로더 통계 검사에서는 collect·광고 요청을 가로채고 전송하지 않았다. 브라우저 차단 때문에 발생한 네트워크 오류와 앱의 JS 예외를 구분했다.
- [x] QA-08 전체 빌드·패키지·배포·운영 버전 확인. 로컬 패키지 5,025개 파일·4,925개 URL·189,884개 내부 참조 검증. GitHub Actions의 전체 빌드·테스트·패키지·배포 성공. 운영 버전·ads.txt·소유권 메타 확인, 실제 사이트에서 거절 후 압축·다운로드 정상, 허용 후 주소 정제, 철회·HEX 설정·영어 개인정보 안내 재확인.

검수 자료는 공개하지 않는 `output/adsense/`에 저장: `content-inventory.json`, `privacy-network.json`, `tools-report.json`, `choice-mobile-*.png`, 도구별 결과 파일·캡처. 실기기나 EEA 현지 광고 노출 검사는 하지 않았다. 광고를 켜지 않았으므로 광고 레이아웃·실제 수익도 검증했다고 기록하지 않는다.

## 5. 광고를 실제로 시작하기 전 별도 단계

- [ ] ADS-LAUNCH-01 EEA·영국·스위스용 인증 CMP를 구성·게시하고 허용·거절·설정 변경을 현지 조건에서 검증. 이번 통계 선택창으로 대체하지 않는다.
- [ ] ADS-LAUNCH-02 광고 대상 페이지를 명시적으로 선정. 탐색 전용·미완성·오류 화면에 일괄 삽입하지 않고 입력·다운로드·게임 버튼과 혼동되지 않도록 배치.
- [ ] ADS-LAUNCH-03 실제 광고 공급자·쿠키·선택 방식에 맞게 개인정보 안내 갱신 후 광고 게재 시작.

### CMP 사전 설정 요청 — 2026-11-04

승인 결과를 기다리는 동안 Google 기본 CMP의 메시지를 준비한다. 메시지 작성·임시 저장과 실제 사이트의 광고 시작을 분리한다. Google은 사이트 추가 후 메시지 생성과 임시 저장을 지원하며, 방문자에게 메시지를 표시하려면 코드 연결도 필요하다. [공식 작성 절차](https://support.google.com/adsense/answer/10960768?hl=ko)

**최신 상태는 아래 ‘CMP 사이트 연결’ 절을 따른다.** 이 절은 계정 메시지 작성·게시 당시의 기록이다. ‘게시됨’ 상태와 게시 스위치 1을 목록에서 확인했다. 계정 게시만으로 코드가 없는 사이트에 동의 창이 표시되지는 않는다.

| 항목 | 준비값 |
|---|---|
| CMP | AdSense ‘개인 정보 보호 및 메시지’의 Google 유럽 규정 메시지 |
| 메시지 이름 | PARKBOK · EU consent · 2026-11 |
| 대상 사이트 | parkbok.com 하나만 선택 |
| 적용 지역 | EEA·영국·스위스. 한국 등 전체 방문자 대상으로 확대하지 않음 |
| 사이트 표시 이름 | parkbok |
| 기본 언어 | English(en) |
| 추가 언어 | de·es·ja·zh-CN·pt-PT·fr, 총 6개. 영어까지 7개 언어의 미리보기 확인. 한국어는 Google 선택 목록에 없어 영어로 대체 |
| 첫 화면 선택 | 동의 / 동의하지 않음 / 옵션 관리, 세 선택 모두 제공 |
| 거절 버튼 | 대상 지역 전체에 표시 |
| 동의 문구 자동 최적화 | 사전 설정안은 끔. 검토한 버튼·문구 구성을 유지 |
| 개인정보 URL | https://parkbok.com/privacy.html — 영어 요약과 한국어 상세 안내 있음 |
| 공식 로고 | assets/brand/logo-transparent-1024.png, PNG 90,093B. 업로드·사이트 연결 완료, 데스크톱·모바일 미리보기 확인 |
| 기본 색 | #2563eb. Google 기본 글꼴·거절 버튼 스타일은 유지 |
| 광고 파트너 | 기존 ‘일반적인 광고 파트너를 자동으로 포함’, 198개를 확인. 목록 변경이나 별도 유료 CMP 가입 없음 |
| 동의 모드 | 최초 조사: 광고 목적 꺼짐(0). 사이트 연결 작업에서 광고 목적·분석 목적 모두 켬(1) 후 저장. 특수 기능 2 꺼짐(0), 자체 목적 0개는 유지 |
| 공개 사이트 | 현재 광고 미게재·GA4 기본 동의 방식 유지. 계정 메시지를 만들었다고 로더를 바로 켜지 않음 |

- [x] CMP-PRE-01 공식 메시지 작성·버튼·언어·개인정보 URL 요건 확인. 현재 운영 코드에는 Google 광고 스크립트가 없고, 자체 통계 선택은 광고 인증 CMP가 아니라는 점 확인.
- [x] CMP-PRE-02 초기에는 한국어·강력 새로고침·영어 모두 iframe이 about:blank/로딩에서 멈췄으며, 개발 로그에 `Could not find event bus in current window context`가 있었다. 사용자가 직접 다시 클릭한 뒤 메뉴가 정상으로 열려 작업을 재개했다. Google 전체 장애나 심사 미승인 때문이라고 단정하지 않는다. 현재 작업을 막는 오류로 남아 있지 않다.
- [x] CMP-PRE-03 위 값을 입력하고 계정 임시 저장. 목록의 ‘초안’, 영어 외 6개, parkbok.com을 확인한 뒤 다시 열어 설정 보존 확인. 7개 언어의 실제 제목·동의/거절/옵션 관리 문구와 데스크톱·모바일 미리보기를 검토했다.
- [x] CMP-PRE-04a ‘게시하면 애드센스 태그를 통해 메시지가 자동으로 게시됩니다’ 안내를 확인하고 게시. 목록의 ‘게시됨’·Unpublish message 스위치 1 확인. 새 약관·계약 수락 단계는 나타나지 않았다. 설정한 메시지는 parkbok.com 한 사이트만 대상으로 한다.
- [ ] CMP-PRE-04b 사이트 코드 연결. CMP 대상 지역에서 현재 통계 선택창과 이중 표시·상충하는 신호가 없는지 검증하고, 지역 외 동작도 확인. 이 연결을 하지 않은 상태를 사이트 적용 완료로 표시하지 않는다.
- [ ] CMP-PRE-05 설정 변경/철회 링크, 거절 후 도구 사용, 재방문 선택 보존, 신규 동의 요청 범위 검증. EEA 현지 조건을 시험하지 않고 검증 완료라고 표시하지 않음.

Google의 인증 메시지 제공은 [공식 CMP 안내](https://support.google.com/adsense/answer/13554116?hl=ko)에서 확인했다. 인증은 사이트 전체의 법률 준수 보증을 뜻하지 않는다. 임시 저장·게시·광고 개시 각각 실제 결과를 확인한 뒤 완료 표시한다.

확인 자료: 공개하지 않는 `output/cmp-setup/`의 `published-message.png`, `draft-list.png`, `mobile-preview.png`, `language-previews.json`, `live-readiness.json`. Google 편집기의 미리보기에는 파트너 수가 0으로 표시됐지만 실제 계정 설정은 198개였다. 미리보기 숫자를 실제 광고 파트너 미설정으로 해석하지 않았다. 실제 서비스에서의 업체 목록·목적 표시도 코드 연결 단계에 재검증한다.

게시 직후 공개 사이트 확인: 광고 스크립트 0개, CMP 스크립트 0개, 통계 선택 전 Google 요청 0건, 기존 통계 선택창 표시. 소유권 메타 태그 정상. 따라서 계정 메시지 게시 완료와 사이트 CMP 작동 완료를 구분한다. 사이트 제품 코드는 변경하지 않았으며 공개 제품 빌드는 `166019408`이다.

이 세 항목은 **현재 심사 재신청을 위한 조건이나 현재 위반 확정 항목이 아니라 광고 개시 전 작업**이다. 승인되더라도 자동으로 광고를 켜지 않는다.

### CMP 사이트 연결 — 2026-11-04

사용자가 사이트 코드 연결·검증·배포를 승인했다. 별도 `codex/cmp-integration` 작업 폴더에서 진행해 Desktop 저장소의 `seo-indexing` 변경을 포함하지 않는다. 아래 기록은 앞부분의 초기 ‘Google 요청 0’ 검수보다 우선한다.

- [x] CMP-CODE-01 계정의 광고 목적·분석 목적 동의 모드를 켬으로 저장. 자동 광고·광고 단위·특수 기능 2·광고 파트너 목록은 변경하지 않음.
- [x] CMP-CODE-02 사용자가 연 ‘광고 차단 회복 → 태그하기’ 화면의 공식 메시지 로더 URL과 `googlefcPresent` 프레임 확인. 오류 방지·광고 허용 강요 메시지와 광고 차단 회복 메시지는 생성·게시하지 않음.
- [x] CMP-CODE-03 `CONSENT_API_READY`의 TCF `gdprApplies`와 `CONSENT_MODE_DATA_READY`의 분석 동의 값을 사용. 언어·시간대로 유럽을 추정하지 않음. 유럽 대상이면 기존 `pb_statistics_v1=allow`로 우회하지 않고 자체 선택창을 숨김. CMP가 대기·오류·차단이면 GA4는 꺼짐.
- [x] CMP-CODE-04 푸터 ‘개인정보·쿠키 설정’에서 유럽은 Google 철회 API, 지역 외는 기존 통계 설정을 엶. 유럽 재열기 즉시 측정 중단, GA 쿠키 삭제, 다른 탭에도 철회 전달. 오래된 콜백으로 측정이 재개되지 않도록 보호.
- [x] CMP-CODE-05 동의 로더·감지 보조 코드의 동의 전 기술적 Google 요청을 한국어·영어 방침에 공개. GA 요청 0과 모든 Google 요청 0을 혼동하지 않음. 광고 SDK 보조 코드가 불릴 수 있으므로 `pauseAdRequests=1`을 동의와 무관하게 계속 유지.
- [x] CMP-QA-01 단위 테스트 205개, Python 9개, 전체 빌드·공통 셸 365개 실패 0. 패키지 5,025개·로컬 참조 189,859개 검사 통과(SEO 동시 배포를 합치기 전 기준).
- [x] CMP-QA-02 운영 호스트에 로컬 응답을 연결하고 실제 Google CMP 로더로 지역 외 흐름 검사. 초기·저장된 거절에서 GA/광고 게재 요청 0. 허용 시 실제 GA 태그와 수집 요청 관찰(수집은 전송 전 차단), 주소 쿼리·해시 제외. 압축·다운로드 정상, 철회 후 추가 측정 0·GA 쿠키 삭제. 8개 언어 × 375/1280, 허용·거절 버튼 44px·넘침 0. HEX·localhost도 확인.
- [x] CMP-QA-03 별도 브라우저의 **모의 유럽 API**에서 기존 허용 우회 차단·중복 창 0·거절 후 색 조합 동작·허용·재열기·철회·다른 탭 중단·CMP 오류 검사. 실제 GA 스크립트를 사용하고 수집은 차단. 이는 실제 EEA 지역·Google 동의 창 확인을 대체하지 않음.
- [x] CMP-QA-04 실제 브라우저에서 Google CMP 네트워크를 차단한 상태로 이미지 선택 → 100KB 목표 압축 → JPG 다운로드 성공. GA 태그 0·통계 허용창 0·측정 중단 상태 유지. SEO 최신 `ba7d60f99`를 합친 뒤 전체 빌드·테스트 205개·Python 10개, 8개 언어 × 2개 폭 브라우저 검사를 다시 통과.
- [x] CMP-QA-05 SEO 병합 후 최종 패키지 5,062개·로컬 참조 213,342개 검사 통과. 사이트맵 core 40·tools 317·colors 176, 총 색인 대상 533개 유지. 이번 작업에서 SEO 색인 정책·페이지 수를 바꾸지 않음.
- [x] CMP-LIVE-01 `e3a0776bc` push·Pages 성공([실행 기록](https://github.com/bokS-B/parkbok-site/actions/runs/41742488564)), 공개 build-info의 전체 SHA 일치. 운영 사이트 375px에서 초기 GA 태그 0·광고 요청 0·pause=1, 허용 후 수집 요청 1건을 전송 전 차단해 관찰. JPG 100KB 목표 압축·다운로드, 철회 후 추가 수집 0·GA 쿠키 0, 색 조합·개인정보 안내 정상, JS 예외 0. `pb_internal=1` 사용. 되돌릴 코드 기준은 기존 SEO 배포 `ba7d60f99`.
- [ ] CMP-EU-01 **실제 유럽 동의 창·현지 허용/거절/철회 검증.** 한국 접속에서 공식 `?fc=alwaysshow&fctype=gdpr`로도 `googlefcInactive`·NOT_APPLICABLE(3)이 반환되어 Google 유럽 창이 표시되지 않았다. 사이트 승인 대기나 전파 지연이 원인이라고 단정하지 않음. 실제 유럽 접속과 공개 배포 후 강제 미리보기를 다시 확인할 것. 전체 ADS-LAUNCH-01과 CMP-PRE-05는 이 검증 전 완료 처리하지 않음.

초기 일반 AdSense 태그 실험은 0×0 광고 요청을 만들었으므로 채택하지 않았다. 공식 메시지 전용 로더·광고 요청 일시중지로 바꾼 뒤 최종 검사에서 광고 게재 요청 0을 확인했다. Google 메시지 태그는 내부 감지용 `osd.js`와 광고 SDK를 추가로 불러올 수 있으며 이를 ‘광고 게재 요청’과 구분했다.

증빙: 공개하지 않는 `output/cmp/google-tagging.png`, `verification.json`, `choice-mobile-light.png`, `choice-mobile-dark.png`, `live-privacy-settings.png`, `live-forced-preview.png`, `live-verification.json`. 공개 배포 후에도 강제 미리보기는 NOT_APPLICABLE(3)·`googlefcInactive`였으므로 CMP-EU-01은 계속 미완료다. Google 관리 화면은 일반 클릭·화면 확인만 사용했으며 개발 로그·DevTools 디버깅은 하지 않았다.

참고: [Google 메시지 API·기본 동의 구현·철회·미리보기](https://developers.google.com/funding-choices/fc-api-docs), [공식 태그 화면 안내](https://support.google.com/adsense/answer/11575177), [광고 요청 일시중지](https://support.google.com/adsense/answer/7670312?hl=en).

### 실제 유럽 접속 재검수 — 2026-11-04

**결과: 실제 독일 접속은 확보했지만 Google 동의 창이 표시되지 않아 기능 검수 실패. 허용·거절·철회 실제 검증은 완료하지 않았다.** 위 ‘현지 조건 미검증’ 상태에서 진전된 점은 실제 GDPR 적용 조건에서도 문제를 재현했다는 것이다. 운영 기능 코드는 바꾸지 않았다.

| ID | 항목 | 실제 결과 |
| --- | --- | --- |
| CMP-EU-02 | 실제 유럽 출구·TLS | 독일 HTTP CONNECT 출구 116.202.172.187. 같은 격리 브라우저의 country.is에서 DE, ipwho.is의 Germany/is_eu=true, Cloudflare의 loc=DE·TLSv1.3을 교차 확인. 인증서 검증 유지. 사용자 Chrome 로그인·파일·운영체제 프록시 설정은 사용하지 않음. |
| CMP-EU-03 | 첫 방문 | 운영 홈·도구 페이지에서 Google 공개 TCF ping: gdprApplies=true, cmpLoaded=true, cmpStatus=loaded, displayStatus=hidden, cmpId=300. googlefcInactive·창 미표시. **실패**. |
| CMP-EU-04 | 강제 미리보기·모바일 | 쿠키 초기화 후 공식 fc=alwaysshow/fctype=gdpr, 1280×900·375×812에서도 창 미표시. **실패**. |
| CMP-EU-05 | 허용·거절·철회 | 허용·거절 버튼이 없어 선택을 시험하지 못함. 실제 푸터의 공식 철회 API 호출도 Google 창을 띄우지 못함. TCF 문자열·선택값을 임의로 만들지 않음. **미완료**. |
| CMP-EU-06 | 안전한 대기 | GA 태그 0·자체 통계 선택창 0·측정/광고 게재 요청 0. Google 응답 200/204, 캡처한 JS 예외·실패 요청 0. 동의 없이 측정이나 광고를 켜지 않음. |
| CMP-EU-07 | 계정과 사이트 대조 | 메시지 Published·parkbok.com 한 사이트·개인정보 URL·광고/분석 동의 모드 1을 재확인. 사용자가 설정 화면을 열었고 이후 정상 화면 조작만 사용. 동일 설정으로 메시지 재게시 완료. 안내에는 전파 최대 1시간이 표시됨. 자동 광고·광고 단위·공급업체 선택은 변경하지 않음. 사이트는 여전히 ‘준비 중’, ads.txt는 ‘승인됨’. |
| CMP-EU-08 | 앱 코드 충돌 분리 | 독일 브라우저의 임시 최소 HTML 응답에 Google 표준 AdSense 태그만 넣어 검사해도 TCF loaded/hidden. 이 진단은 로컬 응답 대체이며 공개 배포한 페이지가 아님. 진단 중 광고/측정 전송은 사전 차단, 운영 코드의 광고 일시중지는 유지. |

**원인은 확정하지 않았다.** Google 메시지 전달·적격성·재게시 전파 조건의 확인이 필요하다. AdSense 승인 대기만으로 원인이라고 단정하지 않으며, Ad Manager의 별도 제품 문서를 AdSense에 그대로 적용하지 않는다. 동의 전 getGoogleConsentModeValues가 아직 제공되지 않는 현상만으로 별도 오류라고 판정하지 않는다. 전체 ADS-LAUNCH-01·CMP-EU-01·허용/거절/철회는 미완료로 유지한다.

증빙은 공개하지 않는 `output/cmp/eu-real-verification.json`, `eu-de-ip-proof.png`, `eu-de-first-desktop.png`, `eu-de-forced-mobile.png`, `eu-de-home-after-republish.png`, `eu-de-chrome-desktop.png`, `eu-account-mode.png`, `eu-published-account.png`, `eu-site-status.png`에 저장. 설치된 Chrome의 별도 임시 브라우저·같은 독일 출구로도 창 미표시를 재현했고 추가 Chrome은 종료했다. `google-support-draft.txt`에 Google 문의용 재현 설명을 작성했으나 **문의·메일·커뮤니티 게시를 전송하지 않았다.**

## 6. 측정 해석 변경

2026-11-04 이후 새 방식이 배포되면 GA4는 통계를 허용한 방문자만 측정한다. 거절·선택 전 이용은 집계하지 않으므로 이전 방문자 수와 그대로 비교하지 않는다. 원본 쿼리·유입 검색어·UTM은 페이지 주소에서 제외한다. Search Console의 자연검색 노출·클릭은 이 동의 선택과 별도로 확인한다. 기존 내부 필터 Testing 상태와 GA4 계정 권한은 변경하지 않았다.

변경 전 동작을 재현한 2026-11-04 01:01~01:03 KST의 운영 도메인 방문은 검수 트래픽이다. 이전 태그의 Google.com 보조 수집 경로에 검수 요청이 남았을 수 있으므로 실제 외부 사용자로 세지 않는다. 이후 새 로더 검증에서는 Google Analytics와 Google.com의 collect 경로를 모두 차단했다.

## 7. 배포 기록

- 구현: `b18f852c94470917fed90adc61568447a80f7b18`.
- HEX 캐시 보완 및 공개 제품 빌드: `e8a6129ef8ab2d1a08a61a5b99602a1b38cb3a31`.
- main fast-forward·push 완료. [Pages 배포](https://github.com/bokS-B/parkbok-site/actions/runs/41674237116) 성공, 운영 `/build-info.json`의 commit 일치.
- 운영 결과: 동의 전·거절 상태의 Google 요청 0, 허용 시 태그 1개+차단해 관찰한 collect 2개, 광고 요청 0, JS 예외 0. `maxKb=100` 압축·다운로드 정상. 운영 검사에도 `pb_internal=1` 적용.
- 이 배포 확인 기록은 별도 문서 커밋(`[skip ci]`)으로 push하며 제품 빌드는 위 SHA를 유지한다.
- 되돌리기 기준: `fd2635dea`.
- 사용자가 할 조작: 현재 없음. 심사 결과를 기다리며, 실제 광고 개시 때 위 별도 단계 진행.

참고: [Google 기본 동의 모드](https://developers.google.com/tag-platform/security/concepts/consent-mode?hl=ko), [GA4 구성 값](https://developers.google.com/analytics/devguides/collection/ga4/reference/config?hl=ko). 한컴독스 관련 문구는 해당 가이드에 공식 출처와 확인일을 적었다.

## 광고 대상 확장 — 2026-12-01

요청: 사용자가 광고 대상 확대를 승인(“넓혀”). 작업 폴더 `parkbok-ads-expand`(브랜치 `claude/ads-expand`, 기준 `7b1f2bd68`). **이 절을 쓴 시점에는 커밋·push·배포를 하지 않았다.** 운영 사이트는 배포 전까지 기존 9개 페이지 그대로다. 이 절은 구현 뒤 검수 지적을 반영한 최종 상태다(아래 ‘검수 지적 처리’).

### 범위 (ADS-LAUNCH-02: 대상은 닫힌 목록과 테스트 목록으로 명시)

| 구역 | 대상 | 페이지 수 |
|---|---|---|
| PDF 도구 | 도구 14개 × 8개 언어(en ko zh ja es pt de fr)의 도구 페이지 | 112 |
| 이미지 도구 | 도구 19개 × 8개 언어의 도구 페이지 | 152 |
| 색상 도구 | picker·palette·converter × 8개 언어 | 24 |
| 한글 파일 가이드 | 기존 5편 그대로 | 5 |
| 합계 | 이전 9개 → | **293** |

- 제외 유지(광고 코드 0): 홈 8, PDF·이미지·색상 허브 각 8, `hwp/`, `text/` 9, `color/hex/` 4,595, `color/gradient`·`color/contrast`·`color/random`(리디렉션 별칭), `photo-select/`, `about`·`privacy`·`terms`, `guide/` 목록과 `photo-signature-size-india`. `wheel/`·`games/`는 이 기준 커밋에 페이지가 없고, 판정 규칙에서도 대상이 아니다.
- 근거: 오케스트레이터가 전달한 검색 노출(28일) — `/color/picker/` 360, `/pdf/split/pt/` 242, `/pdf/remove-pages/es/` 190, `/image/image-compress/de/` 120, `/image/passport-photo/` 116, `/image/image-compress/pt/` 102, `/pdf/split/ja/` 95, `/pdf/remove-pages/` 89, `/pdf/rotate/es/` 78, `/image/image-crop/pt/` 76, `/pdf/watermark/ja/` 73, `/image/product-image-size/ko/` 64. 전달받은 설명은 “광고는 한국어 9개 페이지뿐인데 검색 노출은 외국어 도구 페이지에서 나온다”였다. **이 수치는 이 작업에서 Search Console로 다시 조회하지 않았다.**
- 새 AdSense 광고 단위는 만들지 않았다. `/pdf/compress/ko/`만 기존 `5292267734`, 나머지 292개는 기존 공용 `4454662935`를 쓴다. 계정·자동 광고·CMP 설정은 건드리지 않았다.

### 구현

- [x] ADS-EXP-01 대상 판정을 9개 주소 나열에서 규칙으로 변경. `assets/tool-ads.js`의 `placement(pathname)` 하나가 구역(pdf·image·color)·도구 id·언어로 판정하고 `{lang, slot}` 또는 `null`을 돌려준다. `tools/tool-ads.js`(생성기)는 이 파일을 `require`해서 같은 함수를 쓰므로 생성기와 브라우저 판정이 갈라질 수 없다. **규칙은 닫힌 목록이다**: `sectionTools`에 PDF 14개·이미지 19개·색상 3개의 도구 id가 적혀 있고, 목록에 없는 슬러그(`/pdf/en/`, `/pdf/hex/`, `/image/wheel/`, 새 도구 등)는 광고 대상이 아니다. 그 밖의 명시 항목: 가이드 5편 목록, `/pdf/compress/ko/` 전용 슬롯, 언어 보류 목록 `heldLanguages`(현재 비어 있음).
- [x] ADS-EXP-02 새 도구에는 광고가 붙지 않는다(목록에 없으면 `null`). 광고를 넣거나 빼려면 `assets/tool-ads.js`의 `sectionTools`, `tests/tool-ads.test.js`의 같은 목록, 이 문서를 함께 고친다. 테스트는 광고가 실린 도구 id 목록(PDF 14·이미지 19·색상 3·가이드 5)과 언어별 개수를 고정하므로 한쪽만 고치면 실패한다. 특정 언어만 보류하려면 `heldLanguages`에 언어 코드를 넣고(영어는 `'en'`) 다시 빌드한다 — 이때도 언어별 개수 테스트가 실패하므로 테스트와 이 문서를 함께 고친다.
- [x] ADS-EXP-03 문구 현지화. 광고 라벨·`aria-label`: en Advertisements, ko 광고, zh 广告, ja 広告, es Publicidad, pt Publicidade, de Anzeige, fr Publicité. 영어는 검수 지적에 따라 복수형으로 맞췄다(AdSense 도움말이 허용 라벨로 드는 표기라는 지적이며, 이 작업에서 도움말을 다시 열어 확인하지는 않았다). 푸터 버튼: en Ad privacy settings, ko 광고 개인정보 설정, zh 广告隐私设置, ja 広告のプライバシー設定, es Ajustes de privacidad de anuncios, pt Configurações de privacidade de anúncios, de Datenschutzeinstellungen für Werbung, fr Réglages de confidentialité des publicités. 언어는 주소의 언어 구간으로 정한다(가이드는 ko).
- [x] ADS-EXP-04 색상 템플릿(`color/src/template.html`, `tools/build-color.js`)에 PDF·이미지와 같은 자리(`<main>`의 마지막 블록)를 추가. picker·converter는 도움말(`details.about`) 바로 아래. **palette는 도움말 구역이 없어(`showAbout: false`) ‘다음 도구’ 링크 아래에 놓인다** — 도구 조작부·내보내기 버튼과는 링크 줄로 분리된다. `random` 별칭과 gradient·contrast에는 넣지 않았다.
- [x] ADS-EXP-05 `hidden` 시작, `google-side-rail-overlap="false"`, 페이지당 `ins` 1개는 그대로. PDF·이미지 템플릿은 수정하지 않았다(기존 `{{adAfterHelp}}` 자리 사용). `.pb-tool-ad`의 위 여백만 `clamp(1.75rem, 4vw, 3rem)` → `3rem`(모든 폭에서 48px)으로 넓혔다. 기존 9개 페이지에도 같은 CSS가 적용된다.
- [x] ADS-EXP-06 `privacy.html` 한국어 ‘광고(Google AdSense)’ 항목과 영어 요약의 대상 설명을 새 범위로 갱신하고, 푸터 버튼이 페이지 언어로 표시된다는 점을 추가. 최근 변경일을 2026-12-01로 적었다 — **실제 배포일이 다르면 배포 전에 이 날짜를 배포일로 고친다.** 동의 전 미게재·지역별 동의·철회 방법·HWP 화면 무광고 문장은 그대로다. 방침 본문은 한국어와 영어 요약뿐이다(다른 6개 언어 요약 없음, 별도 작업).
- [x] ADS-EXP-07 `tools/build-sitemaps.js`의 본문 해시에서 광고 자리(`pb-tool-ad` 구역, `main`의 보호 속성, 가이드 주석)를 제외. 이유: 그대로 두면 본문이 안 바뀐 284개 URL의 lastmod가 오늘로 바뀐다. 해시 정의가 바뀐 기존 광고 9개 페이지는 `src/sitemap-lastmod.json`의 해시만 갱신하고 날짜는 기존 값을 1회 수동 유지했다(본문 변경 없음).
- [x] ADS-EXP-08 광고 대상 페이지의 ‘아무것도 서버로 보내지 않는다’ 류 포괄 문장을 파일 범위로 좁혔다. 운영 호스트의 광고 대상 페이지는 선택 전에도 AdSense 태그와 Google 동의 관리 도구를 불러 페이지 주소·IP가 Google에 전달되므로 포괄 문장은 사실과 어긋난다. 고친 곳: (1) `color/src/strings.json`의 공통 `aboutLine` 8개 언어 — en “Colors are calculated in your browser, and images you open are never uploaded to a server.”, ko “색상 계산과 이미지 처리는 브라우저 안에서 이루어지며 이미지는 서버로 전송되지 않습니다.” 등. 이 문장은 색상 허브·gradient·contrast에도 쓰인다. (2) `pdf/src/tools/jpg-to-pdf.json`·`pdf/src/tools/scan.json`·`image/src/tools/stamp-background.json`의 업로드 FAQ 답변 중 en·es·pt·de·fr 15개 — 예: “No. Your photos are processed on your device and never sent to a server.” ko·zh·ja 답변은 ‘처리는 기기 안에서 이루어지며 전송되지 않는다’로 처리 범위에 한정돼 있어 그대로 뒀다. `tests/tool-ads.test.js`의 ‘ad pages never claim that nothing at all is sent from the browser’ 테스트가 광고 대상 293쪽의 HTML 전체(제목·설명·본문·구조화 데이터·내장 문자열)에서 이런 문장을 금지한다.
  - **남긴 것(사용자 판단)**: 검색 설명(meta description)의 ‘업로드 없음’ 문구 — en “nothing is uploaded”, de “nichts wird hochgeladen”, es “no se sube nada”, pt “nada é enviado”, fr “rien n'est envoyé”(광고 대상 약 120쪽) — 는 사용자 파일의 업로드를 가리키는 표현으로 보고 고치지 않았다. pt·fr 표현은 ‘아무것도 전송되지 않는다’로도 읽힐 수 있다. 바꾸면 해당 URL의 검색 설명과 lastmod가 바뀐다.
  - 이 문구 수정으로 본문이 실제로 바뀐 55개 URL의 sitemap lastmod가 2026-12-01이 됐다: 색상 허브 8, picker 8, converter 8, gradient 8, contrast 8, `pdf/jpg-to-pdf`·`pdf/scan`·`image/stamp-background`의 en·es·pt·de·fr 각 5. `privacy.html`까지 합쳐 기준 커밋 대비 lastmod가 바뀐 URL은 56개다. 광고 자리만 추가된 나머지 URL의 날짜는 그대로다.

### 유지한 안전장치 (동의·일시중지·호스트·iframe·내부 방문 로직은 한 줄도 바꾸지 않음, 테스트로 재확인)

- 페이지당 수동 단위 1개, 도움말(또는 본문) 아래. `pauseAdRequests=1`로 시작하고 Google CMP 값이 GRANTED(GDPR 비적용 지역은 NOT_APPLICABLE)일 때만 재개.
- `https://parkbok.com` 이외 호스트(http, www, pages.dev, localhost, 127.0.0.1), iframe, `pb_internal` 방문, 저장소 차단, 외부 강제 CMP 주소에서는 로더를 만들지 않는다. `data-page-path`가 주소와 다르거나 구역·단위 수가 1이 아니면 중단.
- 브라우저 쪽 관문: 대상 판정이 닫힌 목록이라, 목록에 없는 주소에는 광고 구역이 HTML에 있어도 로더를 만들지 않는다(`/pdf/en/`, `/image/en/`, `/pdf/hex/`, `/image/wheel/`, `/pdf/new-tool/` 테스트 포함).
- `hwp/`에는 소유권 메타를 포함한 광고 코드가 없다(check-shell의 ‘HWP 화면 광고 코드’·‘동의 전 직접 Google 로더’ 검사 그대로 통과). 사이트 전체 자동 로더 없음: 패키지된 HTML 4,960개 중 `adsbygoogle.js`를 정적으로 포함한 페이지 0.
- 기존 설계 그대로인 점(검수에서 재확인): 광고 대상 페이지는 동의 여부와 무관하게 `adsbygoogle.js`를 먼저 불러오고 **광고 요청만** 일시중지한다. 이 선로딩이 이번 확장으로 de·fr·es·pt 페이지의 유럽 방문자에게도 일어난다. `privacy.html`의 광고 항목이 이 동작을 설명한다.

### 검수 지적 처리 (2026-12-01)

| 지적 | 재현 | 처리 |
|---|---|---|
| 색상 도구 16쪽 도움말의 ‘서버로 아무것도 보내지 않는다’ 문장(중) | 재현됨. 같은 종류의 문장을 PDF 2개·이미지 1개 도구의 FAQ(en·es·pt·de·fr 15쪽)에서 추가로 찾음 | 수정 — ADS-EXP-08, 재발 방지 테스트 추가 |
| 유럽 언어 페이지 확대와 CMP-EU-01~05 미완료(중) | 코드 결함 아님. 위 CMP-EU 표의 2026-11-04 기록과 일치. 이번에도 유럽 접속 시험은 하지 않음 | 코드로는 언어 보류 스위치 `heldLanguages`만 추가(비어 있음, 테스트 포함). 배포 직후 절차는 아래 ADS-EXP-LIVE-02 |
| pdf·image가 ‘모든 슬러그 허용’(하) | 재현됨: 수정 전 `placement('/pdf/en/')`이 광고 대상으로 판정 | 수정 — 닫힌 목록(ADS-EXP-01) |
| 광고 위 여백이 좁음, 375 폭에서 28px(하) | 수정 전 CSS 값과 일치 | 수정 — 모든 폭 48px(ADS-EXP-05) |
| 영어 라벨 단수형(하) | 사실 | 수정 — Advertisements |
| privacy.html 변경일·다국어 요약(하) | 사실 | 날짜는 배포일과 맞출 것(ADS-EXP-06). 다국어 요약은 하지 않음 |
| 패키징 중 `_build/pages`를 작업 폴더로 삼은 서버와 충돌(환경) | 코드 문제 아님 | 이번 확인은 `python -m http.server 8884 --directory <_build/pages>`를 다른 폴더에서 띄워 진행했고 패키징과 겹치지 않았다 |
| 광고와 무관한 생성물 변경의 보고 범위(보고 정확도) | 재현됨 | 아래 ‘함께 들어가는 무관한 변경’에 기록 |
| 좁은 폭에서 자리 크기(320px 폭 288×100, 1024px 폭 961×280)(기존 설계) | 다시 측정하지 않음 | 변경 없음. ADS-EXP-LIVE-01에 충전율 확인 추가 |
| palette는 링크 줄 바로 아래(정보) | 사실 | 그대로 둠. 여백은 48px로 넓어짐. 빼려면 `sectionTools.color`에서 palette 제거 |
| i18n(결함 없음) | — | 조치 없음 |

### 검증 결과 (2026-12-01, 검수 반영 후, 로컬 Windows, Node 24.14.0 · Python 3.12.10)

- [x] ADS-EXP-QA-01 `node tools/build-all.js`: PDF 120·이미지 160·색상 56·HEX 4,595쪽 생성, 사이트맵 533 URL, 공통 셸 365개 실패 0. 다시 실행해도 작업 트리 차이가 같다(멱등).
- [x] ADS-EXP-QA-02 `node --test tests/*.test.js tests/*.test.cjs`: 402개 통과·실패 0. 광고 테스트 16개(기준 커밋 11개 → 구현 14개 → 검수 반영 16개: 포괄 문장 금지, 언어 보류 스위치), 사이트맵 테스트 1개 추가.
- [x] ADS-EXP-QA-03 `python -m unittest discover -s tests -p "test_*.py"`: 15개 통과.
- [x] ADS-EXP-QA-04 `python tools/package-site.py`: 5,090개 파일, 서비스 533, 로컬 참조 283,415건 검사 통과.
- [x] ADS-EXP-QA-05 패키지(`_build/pages`) 집계: HTML 4,960개 중 광고 포함 293개 — PDF 도구 112/112, 이미지 도구 152/152, 색상 도구 24/48, 가이드 5/7. 언어별: en·zh·ja·es·pt·de·fr 각 36(PDF 14+이미지 19+색상 3), ko 41(가이드 5 포함). 홈 8·허브 24·hwp 1·text 9·color/hex 4,595·photo-select 1·루트 3쪽은 0. 슬롯 `4454662935` 292쪽, `5292267734` 1쪽. 단위 수와 스크립트 수가 다른 페이지 0, 규칙 판정과 실제 광고 유무가 다른 페이지 0, 포괄 문장이 남은 광고 페이지 0, 영어 라벨 Advertisements 36쪽(단수형 0), 새 여백 CSS 293쪽.
- [x] ADS-EXP-QA-06 앱 내장 브라우저, `_build/pages`를 `127.0.0.1:8884`로 열어 확인(검수 반영 후): `/image/image-compress/de/`(375), `/color/palette/ko/`(375), `/color/picker/`(1280, 기존 첫 방문 언어 이동으로 `/color/picker/ko/`로 열림), `/pdf/scan/fr/`(1280), `/pdf/split/`(영어, 창 기본 폭) — 다섯 쪽 모두 광고 구역 `hidden`, Google 스크립트 0, 콘솔 메시지 0(두 차례 조회). 앞의 세 쪽에서는 `display:none`·`main`의 마지막 요소·iframe 0·가로 넘침 0도, `/pdf/scan/fr/`를 뺀 네 쪽에서는 `adsbygoogle` 미정의도 확인. 라벨 Anzeige / 광고 / Publicité / Advertisements. 새 도움말 문장이 화면에 나오는 것을 picker(ko)와 scan(fr)에서 확인. 확인 후 서버를 종료했고 8884 포트가 비어 있음을 확인했다. 구현 단계에서는 `/pdf/split/pt/`, `/image/image-compress/de/`, `/color/picker/`, `/pdf/compress/ko/`를 375·1280 폭에서 확인했다(그때는 여백·라벨 수정 전).
- [x] ADS-EXP-QA-07 자리 확인(진단): 브라우저에서 `hidden`만 임시로 풀어 빈 상자 위치를 봤다. 검수 반영 후 — image-compress(de) 375 폭: 도움말 접기 버튼 48px 아래에 320×133. palette(ko) 375 폭: 링크 줄 48px 아래에 320×133. picker(ko) 1280 폭: 펼친 도움말 48px 아래에 970×321. 가로 넘침 0. **실제 광고가 채워진 화면이 아니다.**

### 미검증 (완료로 표시하지 않음)

- [ ] ADS-EXP-LIVE-01 배포 후 운영 호스트에서 새 대상 페이지의 실제 광고 요청·게재·미충전 시 숨김, 광고가 채워졌을 때의 레이아웃 이동(데스크톱 280px·모바일 100px 자리), ‘다시 시작’·도움말 접기 직후의 광고 위치. 로컬은 설계상 미게재라 확인할 수 없다. 320~359px·1024~1047px 폭에서는 자리가 명목 크기보다 작다는 검수 측정(288×100, 961×280)이 있으므로 AdSense 페이지 URL 보고서에서 충전율을 보고 낮으면 별도 작업으로 크기 규칙을 조정한다.
- [ ] ADS-EXP-LIVE-02 EEA·영국·스위스 방문자. 위 CMP-EU-01~05(2026-11-04)는 독일 접속에서 Google 동의 창·철회 창이 표시되지 않은 채 미완료이고 이번에도 재검증하지 않았다. 창이 뜨지 않으면 이 지역에서는 광고를 요청하지 않으므로(안전한 쪽으로 실패) 수익이 없고, `privacy.html`의 ‘푸터의 광고 개인정보 설정에서 선택을 확인·철회할 수 있다’는 문장이 실제로 동작하는지도 확인되지 않은 상태다. **배포 직후 유럽 접속으로 CMP-EU-01~05를 다시 수행한다. 그때도 동의 창·철회 창이 뜨지 않으면 원인을 찾을 때까지 de·fr·es·pt를 보류할지 사용자가 정한다**(보류 방법: `heldLanguages`에 해당 언어 코드, 다시 빌드, 테스트 개수와 이 문서 갱신).
- [ ] ADS-EXP-LIVE-03 외국어 라벨·푸터 버튼 문구, 이번에 고친 외국어 도움말·FAQ 문장의 원어민 검수. 넓은 화면의 오른쪽 자동 광고가 새 페이지(특히 palette 스튜디오, 이미지 작업 화면)에서 어떻게 보이는지.
- [ ] ADS-EXP-LIVE-04 공용 슬롯 하나를 292쪽이 함께 쓰므로 AdSense 광고 단위 보고서로는 페이지를 구분할 수 없다. 성과 비교는 페이지(URL) 보고서로 해야 한다.

### 함께 들어가는 무관한 변경 (광고 변경이 아님)

- 빌드를 다시 돌리면서 이미지 페이지 160쪽 전부(허브 8 + 도구 152)에서 빈 줄 3개씩, 모두 480줄이 사라졌다. 기준 커밋의 저장본이 생성기 출력과 달랐던 것이다.
- `image/image-compress/` 8쪽의 `<script src="/image/tools/image-compress.js?v=ec36ac8a34">`가 `?v=935b360f35`로 바뀐다. `image/tools/image-compress.js`는 수정하지 않았다. 현재 파일(LF)의 해시가 `935b360f35`, 같은 내용을 CRLF로 바꾼 해시가 `ec36ac8a34`로, 기준 커밋의 저장본이 CRLF 체크아웃에서 만들어진 값이었다. CI(Linux, LF)가 만드는 값과 같아진 것이며 동작과 lastmod에는 영향이 없다.
- 되돌리기 기준: `7b1f2bd68`. 범위만 줄이려면 `assets/tool-ads.js`의 `sectionTools`(도구 단위)·`heldLanguages`(언어 단위)를 고치고 다시 빌드한 뒤 테스트 목록과 이 문서를 맞춘다.


---

## 2026-12-06 확장 기록 (셀러·상세이미지·한국어 가이드·텍스트 도구)

- `assets/tool-ads.js` 수동 광고 대상을 293쪽 → 313쪽으로 확장:
  - 이미지 도구: `detail-image-split` 8개 언어(+8쪽, 총 20개 도구 × 8 = 160쪽)
  - 가이드: 신규 고의도 한국어 가이드 6편 추가 (`mask-id-card-personal-info`, `passport-id-photo-size-limit`, `reduce-attachment-file-size`, `smartstore-coupang-image-size`, `split-tall-detail-image`, `transparent-stamp-for-pdf`, 총 11편)
  - 셀러 도구: `/seller/margin-calculator/` 추가 (+1쪽, `/seller/` 허브는 0)
  - 텍스트·검수 도구: `char-count`, `remove-line-breaks`, `smartstore-invoice`, `photo-ledger-check`, `takeout-date-check` (+5쪽, `/text/` 허브 및 나머지 텍스트 도구는 0)
  - Google Privacy & messaging CMP 폴백 대기 시간 `1500ms` → `300ms`로 단축
- `privacy.html` 최근 변경일(2026-12-06) 및 한·영 광고 대상 범위 안내 갱신

- 2026-12-06 2차 확장(313쪽 → 318쪽): 실무 해결 한국어 가이드 5편 추가 (`online-seller-margin-guide`, `smartstore-invoice-excel-errors`, `iphone-heic-to-jpg-batch`, `pdf-copy-remove-line-breaks`, `phone-photo-to-scan-pdf`, 총 16편). `privacy.html` 한·영 가이드 편수 갱신 완료.
- 2026-12-06 3차 확장(페이지당 수동 1슬롯 → OP.GG형 상·중·하 3슬롯): `tools/tool-ads.js`, `assets/tool-ads.js`, `pdf/image/color` 템플릿, `tools/build-site.js` 갱신 (`pb-tool-ad-top` 970×90/320×50, `pb-tool-ad-mid` 970×90/320×100, `pb-tool-ad` 970×280/320×100 + 와이드 자동 사이드 레일). 도구 작업 영역 내부(`#in`~`#out`)에는 배치하지 않음.
- 2026-12-14 4차 확장(최대 노출 구성 — 318쪽 → 374쪽 + 와이드 1560px+ 좌·우 수동 스티키 사이드 레일 `160×600` 추가):
  - `assets/tool-ads.js`, `tools/tool-ads.js`, `tools/build-{pdf,image,color,site}.js`, `pdf/image/color/src/template.html` 갱신
  - 홈 8쪽, PDF/이미지/색상 허브 24쪽, 색상 `gradient`/`contrast` 16쪽, 텍스트 도구·허브 +4쪽, 셀러 허브 +1쪽, `photo-select/` +1쪽, 가이드 허브 + `photo-signature-size-india` +2쪽 포함 총 374쪽 (`/hwp/`, `/color/hex/`, `/color/random/`, 소개·약관·방침은 무광고 유지)
  - 모든 수동 슬롯에 반응형 `data-ad-format` + `data-full-width-responsive="true"` 추가 및 `1560px` 이상에서 좌·우 고정 `160×600` 사이드 레일(`#pb-tool-ad-rail-left`, `#pb-tool-ad-rail-right`) 동적 마운트
