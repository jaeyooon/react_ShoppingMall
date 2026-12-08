const express = require('express');     // Express 모듈 불러오기
const path = require('path');
const fs = require('fs');
const app = express(); // 새로운 Express App 생성
const cors = require('cors');
const port = process.env.PORT || 4000;  // 배포 환경에서는 호스팅 서비스가 정해주는 PORT 사용, 로컬은 4000
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

// 업로드 이미지 폴더 (uploads는 .gitignore 되어있어서 배포 서버에는 폴더가 없을 수 있으므로 없으면 생성)
const uploadsDir = path.join(__dirname, '../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

// 프론트엔드 빌드 결과물 (frontend 폴더에서 npm run build 하면 생성됨)
const frontendDist = path.join(__dirname, '../../frontend/dist');

app.use(cors());
app.use(express.json());    // JSON 형태의 요청 body를 파싱하기 위해 express.json() 미들웨어를 사용

mongoose.connect(process.env.MONGO_URI) // 환경변수 이용
    .then(() => {
        console.log('연결 완료');
    })
    .catch(err => {
        console.error(err);
    })

app.use('/users', require('./routes/users'));    // ✨ /users 경로로 요청을 들어오면 ./routes/users 로 전달해줌
app.use('/products', require('./routes/products'));

app.use(express.static(uploadsDir));    // uploads 폴더의 이미지 제공 (예: /1696694066631_cat.jpg)

// 배포 시: 프론트엔드(React) 빌드 파일 제공
// dist 폴더가 있을 때만 동작하므로 로컬 개발(npm run dev)에는 영향 없음
if (fs.existsSync(frontendDist)) {
    app.use(express.static(frontendDist));
    // /product/123 처럼 React Router 경로로 바로 접속하거나 새로고침해도 index.html을 내려줌
    app.get('*', (req, res) => {
        res.sendFile(path.join(frontendDist, 'index.html'));
    });
}

app.use((error, req, res, next) => {    // 에러 처리기 (모든 라우트 뒤에 위치해야 함)
    res.status(error.status || 500);
    res.send(error.message || '서버에서 에러가 났습니다.');
})

app.listen(port, () => {    // listen 메소드를 이용해서 Express App 실행
    console.log(`${port}번에서 실행이 되었습니다.`);
});
