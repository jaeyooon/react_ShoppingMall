const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const Product = require('../models/Product');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // uploads 폴더에 이미지 저장 (실행 위치와 상관없이 backend/uploads를 가리키도록 절대 경로 사용)
        cb(null, path.join(__dirname, '../../uploads'))
    },
    filename: function (req, file, cb) {
        cb(null, `${Date.now()}_${file.originalname}`)
    }
})

const upload = multer({ storage: storage }).single('file')

router.post('/image', auth, admin, async (req, res, next) => {
    upload(req, res, err => {
        if(err) {
            return res.status(500).send(err);   // 서버 에러 500
        }
        return res.json({ fileName: res.req.file.filename });   // 프론트엔드에 파일 이름 전달
    })
})    


router.get('/:id', auth, async(req, res, next) => {

    const type = req.query.type;
    let productIds = req.params.id;

    if(type === 'array') {
        // id = 123456678, 13456789, 14567890
        // productIds = ['123456678', '13456789', '14567890'] 이런식으로 들어가도록 해줌

        let ids = productIds.split(',');
        productIds = ids.map(item => {
            return item
        })
    }

    // productId를 이용해서 DB에서 productId와 같은 상품의 정보를 가져옴.
    try {
        const product = await Product
            .find({ _id: { $in: productIds } })
            .populate('writer');

            return res.status(200).send(product);

    } catch (error) {
        next(error);
    }

})


router.get('/', async (req, res, next) => {    // 데이터를 가져오는 것이므로 get 요청
    // asc 오름차순, desc 내림차순
    const order = req.query.order ? req.query.order : 'desc';   // 상품 정렬 옵션-내림차순 or 오름차순 (localhost:4000/product?order=desc)
    const sortBy = req.query.sortBy ? req.query.sortBy : '_id';   // _id를 이용해서 정렬
    const limit = req.query.limit ? Number(req.query.limit) : 20;
    const skip = req.query.skip ? Number(req.query.skip) : 0;
    const term = req.query.searchTerm;

    let findArgs = {};  // 객체
    for (let key in req.query.filters) {     // filters의 key ===> continents 또는 prices
        if (req.query.filters[key].length > 0) {     // 체크박스(continents)나 라디오박스(price)에 체크된 것이 있을 경우
            if (key === 'price') {
                findArgs[key] = {
                    // Greater than equal
                    $gte: req.query.filters[key][0],
                    // Less than equal
                    $lte: req.query.filters[key][1]
                }
                
            } else {
                findArgs[key] = req.query.filters[key]; 
            }              
        }
    }

    if(term) {
        findArgs["$text"] = { $search: term };
    }

    console.log(findArgs);
    
    try {
        const products = await Product.find(findArgs)   // findArgs를 통해 필터링 된 데이터만 가져올 수 있게 됨.
        .populate('writer')     // populate을 통해 해당 writer의 모든 정보를 가져올 수 있음
        .sort([[sortBy, order]])
        .skip(skip)
        .limit(limit)

        const productsTotal = await Product.countDocuments(findArgs);   // MongoDB에서 document 는 row, findArg로 조건을 줘서 더보기 버튼 표시 유무 결정
        const hasMore = skip + limit < productsTotal ? true : false;
   
        return res.status(200).json({
            products,    // Client에 products를 보내줌.
            hasMore     // Clinet에 hasMore 보내줌으로서 더보기 버튼 표시 유무 결정
        })

    } catch (error) {
        next(error);   
    }
})


router.post('/', auth, admin, async (req, res, next) => {    // 관리자만 상품 업로드 가능 (auth → admin 순서로 체크)
    try {
        const product = new Product(req.body);    // 객체 생성
        await product.save();     // save 메서드를 통해 DB에 저장 (await 해야 저장 에러를 잡을 수 있음)
        return res.sendStatus(201);
    } catch (error) {
        next(error);    // 에러처리기로 에러 보내줌.
    }
})


// 상품 수정 (관리자만)
router.put('/:id', auth, admin, async (req, res, next) => {
    try {
        // writer, sold, views 등이 덮어써지지 않도록 수정 가능한 필드만 골라서 업데이트
        const { title, description, price, continents, images } = req.body;

        const product = await Product.findByIdAndUpdate(
            req.params.id,
            { title, description, price, continents, images },
            { new: true, runValidators: true }    // new: 수정된 문서를 반환, runValidators: 스키마 검사(maxLength 등)
        );

        if (!product) return res.status(404).send('존재하지 않는 상품입니다.');
        return res.status(200).json(product);
    } catch (error) {
        next(error);
    }
})


// 상품 삭제 (관리자만)
router.delete('/:id', auth, admin, async (req, res, next) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);
        if (!product) return res.status(404).send('존재하지 않는 상품입니다.');

        // uploads 폴더에 저장된 이미지 파일도 함께 삭제 (실패해도 상품 삭제에는 영향 없음)
        product.images.forEach(image => {
            const filePath = path.join(__dirname, '../../uploads', path.basename(image));
            fs.unlink(filePath, err => {
                if (err) console.error('이미지 삭제 실패:', filePath, err.message);
            });
        });

        return res.sendStatus(200);
    } catch (error) {
        next(error);
    }
})


module.exports = router;