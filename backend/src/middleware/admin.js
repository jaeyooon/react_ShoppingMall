// auth 미들웨어 다음에 사용해야 함 (req.user가 필요)
let admin = (req, res, next) => {
    if (!req.user || req.user.role !== 1) {     // 일반유저 : 0, Admin 유저 : 1
        return res.status(403).send('관리자만 접근할 수 있습니다.');
    }
    next();
}

module.exports = admin;
