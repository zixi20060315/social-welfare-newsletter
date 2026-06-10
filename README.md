# 부경대학교 사회복지학과 뉴스레터

정적 프론트엔드 뉴스레터 사이트입니다. 홈, 검색, 지난 호 목록, PDF 온라인 보기, 관리자 로그인, PDF 업로드, 수정, 삭제 화면을 포함합니다.

## 실행

`index.html`을 브라우저에서 열면 샘플 데이터로 화면을 확인할 수 있습니다.

## Firebase 연결

1. Firebase 프로젝트를 생성합니다.
2. Authentication에서 이메일/비밀번호 로그인을 활성화합니다.
3. Firestore Database와 Storage를 활성화합니다.
4. `app.js`의 `firebaseConfig` 값을 프로젝트 설정값으로 교체합니다.
5. Firestore 컬렉션 이름은 `newsletters`입니다.

뉴스레터 문서 필드:

```json
{
  "title": "2026년 6월 사회복지학과 뉴스레터",
  "summary": "뉴스레터 설명",
  "publishedAt": "2026-06-01",
  "pdfUrl": "https://..."
}
```

## 파일

- `index.html`: 화면 구조와 템플릿
- `styles.css`: 반응형 디자인
- `app.js`: 라우팅, 검색, Firebase 연동, 관리자 기능
