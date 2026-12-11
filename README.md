# 영드림아우름센터 강사 소개 웹페이지

코디세이 1-1 "나를 소개하는 웹페이지 처음부터 만들기" 과제입니다. 외부 라이브러리 없이 HTML, CSS, JavaScript만으로 만들었습니다.

- 배포 URL: **아직 배포 전** (GitHub Pages로 배포한 뒤 주소를 여기에 적습니다)
- 보고서: [docs/보고서.md](docs/보고서.md)
- 검사 기록: [docs/verification.md](docs/verification.md)

## 화면

| 데스크톱 | 모바일 | 다크 모드 |
| --- | --- | --- |
| ![데스크톱 화면](docs/screenshots/01-desktop.png) | ![모바일 화면](docs/screenshots/02-mobile.png) | ![다크 모드 화면](docs/screenshots/03-dark.png) |

## 기능

| 기능 | 동작 |
| --- | --- |
| 반응형 | 모바일부터 만들고 768px(태블릿), 1024px(데스크톱)에서 배치가 바뀝니다 |
| 햄버거 메뉴 | 767px 이하에서 나타나고, 누를 때마다 메뉴가 열리고 닫힙니다 |
| 부드러운 스크롤 | 메뉴를 누르면 해당 구역으로 이동합니다 |
| 메뉴 배경 | **60px** 이상 내려가면 배경색이 생깁니다 |
| 맨 위로 버튼 | **300px** 이상 내려가면 나타납니다 |
| 스크롤 애니메이션 | 요소가 **20%(threshold 0.2)** 보이면 나타납니다 |
| 다크 모드 | 버튼으로 바꾸고, `localStorage`에 저장해 새로고침해도 유지됩니다 |
| 프로젝트 목록 | GitHub API에서 저장소를 불러옵니다(복제한 저장소 제외, 최대 12개). 로딩·성공·에러(다시 시도)·빈 목록 상태가 있습니다 |
| 문의 폼 | 빈 칸과 이메일 형식을 검사합니다. 실제 전송은 하지 않습니다 |
| 방탈출 퀴즈 | 센터 이벤트를 맛보는 그림 문제 1개 |

보너스 과제 중 **언어별 필터, 타자기 효과, 시스템 다크 모드 감지**를 넣었습니다. 폼 실제 전송은 하지 않았습니다.

## 사용 기술

- HTML5 시맨틱 태그
- CSS3: 변수, Flexbox, Grid, 미디어 쿼리
- JavaScript(ES6+): DOM, 이벤트, `fetch`와 `async/await`, IntersectionObserver
- GitHub REST API (로그인 없이 부르면 시간당 60회까지)

## 폴더 구조

```text
index.html        화면의 뼈대
css/style.css     꾸미기
js/main.js        동작
images/           프로필 그림, 퀴즈 그림
docs/             보고서, 검사 기록, 스크린샷
```

## 내 컴퓨터에서 열기

VS Code에서 이 폴더를 열고, `index.html`에서 마우스 오른쪽 버튼 → **Open with Live Server**를 누릅니다.

Live Server가 없으면 이 폴더에서 아래 명령을 실행한 뒤 브라우저에서 `http://localhost:8011`을 엽니다.

```powershell
python -m http.server 8011
```
