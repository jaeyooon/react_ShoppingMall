const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const admin = require('../middleware/admin');
const Product = require('../models/Product');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

// ─── 이미지 저장소 설정 ───────────────────────────────────────────
// Cloudinary 환경변수가 있으면 Cloudinary에 저장 (배포 환경: 서버가 재시작돼도 이미지가 사라지지 않음)
// 없으면 backend/uploads 폴더에 저장 (로컬 개발용)
const useCloudinary = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET
);

if (useCloudinary) {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true    // https 주소 사용
    });
}
console.log(`이미지 저장소: ${useCloudinary ? 'Cloudinary' : '로컬 uploads 폴더'}`);

const CLOUDINARY_FOLDER = 'smile-tour';     // Cloudinary 안에서 이미지를 모아둘 폴더 이름
const uploadsDir = path.join(__dirname, '../../uploads');

const diskStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        // uploads 폴더에 이미지 저장 (실행 위치와 상관없이 backend/uploads를 가리키도록 절대 경로 사용)
        cb(null, uploadsDir)
    },
    filename: function (req, file, cb) {
        cb(null, `${Date.now()}_${file.originalname}`)
    }
})

const upload = multer({
    // Cloudinary를 쓸 때는 디스크에 저장하지 않고 메모리에 잠깐 들고 있다가 바로 Cloudinary로 보냄
    storage: useCloudinary ? multer.memoryStorage() : diskStorage,
    limits: { fileSize: 10 * 1024 * 1024 },     // 최대 10MB
    fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image/')) {
            return cb(new Error('이미지 파일만 업로드할 수 있습니다.'));
        }
        cb(null, true);
    }
}).single('file')

// 메모리에 있는 파일(buffer)을 Cloudinary에 업로드
const uploadToCloudinary = (buffer) => new Promise((resolve, reject) => {
    cloudinary.uploader
        .upload_stream({ folder: CLOUDINARY_FOLDER, resource_type: 'image' }, (error, result) => {
            if (error) return reject(error);
            resolve(result);
        })
        .end(buffer);
});

// Cloudinary 이미지 주소에서 public_id 추출 (삭제할 때 필요)
// https://res.cloudinary.com/<cloud>/image/upload/v1712345678/smile-tour/abc123.jpg → smile-tour/abc123
const getCloudinaryPublicId = (url) => {
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
    return match ? match[1] : null;
};

// 상품 이미지 1개 삭제 (Cloudinary 주소면 Cloudinary에서, 파일 이름이면 uploads 폴더에서)
const deleteImage = async (image) => {
    if (/^https?:\/\//.test(image)) {
        const publicId = getCloudinaryPublicId(image);
        if (useCloudinary && publicId) {
            await cloudinary.uploader.destroy(publicId);
        }
        return;
    }
    await fs.promises.unlink(path.join(uploadsDir, path.basename(image)));
};
// ────────────────────────────────────────────────────────────────

router.post('/image', auth, admin, (req, res, next) => {
    upload(req, res, async err => {
        if (err) {
            return res.status(400).send(err.message);   // 용량 초과, 이미지가 아닌 파일 등
        }
        if (!req.file) {
            return res.status(400).send('업로드할 파일이 없습니다.');
        }

        // 로컬 저장: 파일 이름을 전달 (예: 1696694066631_cat.jpg)
        if (!useCloudinary) {
            return res.json({ fileName: req.file.filename });
        }

        // Cloudinary 저장: 이미지 전체 주소를 전달 (예: https://res.cloudinary.com/...)
        // 프론트엔드는 fileName을 그대로 product.images 배열에 넣으므로 응답 형식은 같게 유지
        try {
            const result = await uploadToCloudinary(req.file.buffer);
            return res.json({ fileName: result.secure_url });
        } catch (error) {
            next(error);
        }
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

        // 상품 이미지도 함께 삭제 (Cloudinary 또는 uploads 폴더, 실패해도 상품 삭제에는 영향 없음)
        product.images.forEach(image => {
            deleteImage(image).catch(err => console.error('이미지 삭제 실패:', image, err.message));
        });

        return res.sendStatus(200);
    } catch (error) {
        next(error);
    }
})


module.exports = router;