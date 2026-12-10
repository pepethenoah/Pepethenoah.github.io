# 개인 웹사이트

에세이 · 논문 · 레포트를 모아두는 개인 사이트예요. GitHub Pages(Jekyll)로 돌아가요.
한국어 / English / 中文 전환과 다크 / 라이트 모드를 지원해요.

## 폴더 구조

| 위치 | 내용 |
|---|---|
| `_data/profile.yml` | 메인 화면의 이름, 소개, 사진, 링크, 소식(News) |
| `about.md` | 소개(About Me) 페이지 |
| `_posts/` | 글 (파일 하나가 글 하나) |
| `_data/tags.yml` | 주제 태그의 언어별 이름 |
| `_data/types.yml` | 글 종류(에세이/논문/레포트) 이름. 사이드바 '글' 메뉴에 자동으로 나와요 |
| `writing/` | 종류별 목록 페이지. 종류를 새로 추가하면 여기에 파일도 하나 복사해 `type`과 `permalink`만 바꿔요 |
| `_data/i18n.yml` | 메뉴, 버튼 등 화면 문구 |
| `assets/pdf/`, `assets/img/` | PDF 원본, 사진 |
| `assets/css/style.css` | 디자인 (맨 위 색상 값만 바꿔도 분위기가 바뀌어요) |

## 글 올리기

`_posts/` 폴더에 `날짜-영문제목.md` 파일을 만들어요. 예: `_posts/2027-01-15-my-essay.md`

```markdown
---
title: "글 제목"
type: essay                 # essay / paper / report
tags: [philosophy, writing] # _data/tags.yml 에 있는 키 (없으면 적은 그대로 보여요)
lang: ko                    # 이 글을 쓴 언어: ko / en / zh
---

여기부터 본문을 마크다운으로 써요.
```

추가로 쓸 수 있는 항목:

- `pdf: /assets/pdf/파일명.pdf`: 원본 PDF 링크 버튼
- `abstract: |`: 초록 박스 (논문용)
- `subtitle: "부제"`
- `math: true`: 수식 사용. 본문 안 수식은 `$$x^2$$`, 따로 줄에 쓰는 수식은 앞뒤로 빈 줄을 둔 `$$ ... $$`

## 번역본 올리기

1. 원문에 `ref: 아무-이름`을 추가해요.
2. 번역본 파일을 따로 만들고 같은 `ref`, 해당 `lang`, `translation: true`를 적어요.

```markdown
---
title: "On Writing"
lang: en
ref: on-writing
translation: true
type: essay
tags: [writing, philosophy]
---
```

방문자가 고른 언어에 번역본이 있으면 그 번역본을 보여주고, 없으면 원문을 보여줘요.
목록에서도 한 글로 묶여서 개수가 중복으로 세지지 않아요.

## 내 컴퓨터에서 미리 보기 (선택)

[Ruby](https://www.ruby-lang.org/)가 설치되어 있어야 해요.

```bash
gem install jekyll kramdown-parser-gfm webrick
jekyll serve
```

그다음 브라우저에서 http://localhost:4000 을 열어요.

## 배포

`아이디.github.io`라는 이름의 저장소에 올리면 GitHub Pages가 자동으로 사이트를 만들어요.
저장소 Settings → Pages에서 Source를 `Deploy from a branch`, 브랜치를 `main` / `/ (root)`로 지정해요.

폰트: CMU Serif (SIL Open Font License, `assets/fonts/LICENSE-OFL.txt`), Noto Serif KR / SC (Google Fonts)
