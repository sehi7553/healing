# 픽셀 마을
## 로컬 실행
npm install → npm start → http://localhost:3000
(DATABASE_URL 이 없으면 data.json 파일에 저장됩니다)

## 인터넷 배포 (Render + Neon)
1. https://neon.tech 에서 무료 Postgres 생성 → Connection string 복사
2. Render Web Service 의 Environment 에 DATABASE_URL = (복사한 주소) 추가
3. Build: npm install / Start: npm start
