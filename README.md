# 책빛 - AI 표지 도서관리 시스템

React에서 `fetch` 기반 CRUD를 구현하고, OpenAI Image API로 도서 표지를 생성해 저장하는 프론트엔드 프로젝트입니다. 도서를 등록하고 프롬프트를 다듬은 뒤 AI 표지를 생성하여 컬렉션에 반영하는 과정을 시연합니다.

## 주요 기능

- 도서 목록 조회, 등록, 상세 조회, 수정, 삭제
- 도서 내용 기반 AI 키워드 자동 추출 및 표지 프롬프트 편집
- OpenAI Image API 이미지 생성, 미리보기, 저장 및 재생성
- 저장된 AI 표지를 목록 및 상세 화면에 즉시 반영
- 제목/저자 검색 및 장르 필터
- Vercel SPA 경로 직접 접근 및 새로고침 지원

## 기술 스택

- React 19, Vite, React Router
- `json-server` 로컬 REST API 및 `db.json` 저장소
- OpenAI Image API (`gpt-image-2`)
- Vercel 정적 프론트엔드 배포

## 로컬 실행

```bash
npm install
npm start
```

`npm start`는 두 프로세스를 함께 실행합니다.

- Vite 프론트엔드: 터미널에 표시되는 개발 URL
- 도서 REST API: `http://localhost:4000/books`

브라우저에서 도서 CRUD와 AI 표지 생성·저장·화면 반영 흐름을 확인할 수 있습니다.

## 시연 흐름

1. 목록에서 등록된 도서를 확인하고 `새 도서 등록`으로 이동합니다.
2. 제목, 저자, 장르, 내용을 입력해 도서 기본 정보를 등록합니다.
3. AI 단계에서 내용 기반으로 추출된 키워드와 기본 프롬프트를 확인하고 필요하면 수정합니다.
4. 발표용 OpenAI API Key를 입력해 표지를 생성하고, 미리보기 또는 재생성을 확인합니다.
5. `이 표지로 저장하기`를 눌러 상세 화면과 목록 화면에 표지가 반영되는 것을 보여줍니다.
6. 상세 화면에서 도서 정보 수정과 삭제까지 수행해 CRUD 흐름을 마무리합니다.

신규 등록은 AI 표지를 저장한 후에 완료됩니다. 기존 샘플 도서는 표지 없이도 표시되며, 필요할 때 상세 화면에서 표지를 생성할 수 있습니다.

도서별 조회수는 AI 표지가 사용자 클릭을 유도하는지 확인하기 위한 보조 지표입니다. 상세 화면 진입 시 해당 도서의 조회수가 증가하며, 목록 카드와 상세 화면에서 도서별 수치만 확인할 수 있습니다.

## Vercel 시연 준비

이 프로젝트는 Vercel에서 프론트엔드만 제공하고, 발표 노트북에서 `json-server`를 실행하는 구성입니다.

1. 발표 전에 노트북에서 `npm run server`를 실행합니다.
2. Vercel 배포 URL을 발표에 사용할 Chrome 프로필에서 엽니다.
3. 사이트가 로컬 네트워크 접근 권한을 요청하면 허용합니다.
4. 등록, AI 표지 생성·저장, 상세 반영, 수정, 삭제까지 한 번 리허설합니다.

최신 Chrome은 배포 사이트가 `localhost`의 서버에 접속할 때 로컬 네트워크 접근 권한을 요청할 수 있습니다. 발표 직전에 처음 허용하는 상황을 피하기 위해 미리 승인해 둡니다.

## API Key 및 데이터 관리

- OpenAI API Key는 생성 화면의 입력 상태에서만 사용되며 코드나 `db.json`에 저장되지 않습니다.
- 시연에는 별도의 임시 키를 사용하고 발표 후 폐기합니다.
- AI 표지는 미리보기 후 브라우저에서 저장용 JPEG Data URL로 자동 최적화되어 `coverImageUrl`에 저장됩니다. 이는 로컬 `json-server`의 요청 크기 제한 안에서 안정적으로 시연하기 위한 처리입니다.
- 시연을 다시 시작하려면 발표 전에 보관한 원본 `db.json`으로 되돌립니다.

## 명령어

```bash
npm run dev       # 프론트엔드 개발 서버
npm run server    # json-server만 실행
npm start         # 프론트엔드와 json-server 동시 실행
npm run lint      # ESLint 검사
npm run build     # 배포 빌드
npm run preview   # 빌드 결과 미리보기
```

## 데이터 형태

```json
{
  "id": "1",
  "title": "도서 제목",
  "author": "저자",
  "genre": ["소설"],
  "content": "도서 소개",
  "coverImageUrl": "data:image/jpeg;base64,...",
  "createdAt": "ISO timestamp",
  "updatedAt": "ISO timestamp",
  "views": 0,
  "likes": 0
}
```

`views`는 도서별 표지 클릭 반응을 확인하기 위한 값으로, 상세 페이지 열람 시 증가하며 목록과 상세 화면에 표시됩니다. 전체 조회수 통계는 제공하지 않습니다. `likes`는 기존 데이터 호환을 위해 보존하며 이번 시연 UI에서는 변경하지 않습니다.
