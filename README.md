# 아기 옷장

사용 주소: https://morn24.github.io/isocloset/

계획과 결정은 [PLAN.md](PLAN.md)에 있다.

```
npm install
npm run dev       # 개발 (http://localhost:5180)
npm run build     # dist/ 만들기
npm run preview   # 배포본 확인 (http://localhost:5181)
npm test          # 추천·라벨·사이즈·색 로직 테스트
npm run labels    # src/core/taxonomy.js의 prompts를 바꿨을 때
```

분류 정확도 재기: `node scripts/embed-photos.mjs <사진 폴더> <결과.json>` 다음 `node scripts/eval.mjs <결과.json> <정답.json>`

- `src/core/` 분류·색·추천 로직 (화면과 무관, 테스트 대상)
- `src/ai/` 폰 안에서 도는 AI와 라벨 읽기
- `src/ui/`, `src/store.js` 화면과 상태
- `public/sw.js` 오프라인, 갤러리 공유, 멀티스레드용 헤더
