// 상품 이미지 값(product.images의 각 항목)을 <img src>에 넣을 주소로 바꿔줌
//
// - Cloudinary에 저장된 이미지: 전체 주소가 저장되어 있음 → 그대로 사용
//     https://res.cloudinary.com/.../smile-tour/abc123.jpg
// - 로컬 uploads 폴더에 저장된 이미지(예전 방식): 파일 이름만 저장되어 있음 → 백엔드 주소를 앞에 붙임
//     1696694066631_cat.jpg → http://localhost:4000/1696694066631_cat.jpg
//
// absolute: true → 공유 미리보기(og:image)처럼 반드시 전체 주소(https://...)가 필요할 때 사용
export function getImageUrl(image, { absolute = false } = {}) {
  if (!image) return undefined;
  if (/^https?:\/\//.test(image)) return image;

  const base = import.meta.env.VITE_SERVER_URL || (absolute ? import.meta.env.VITE_SITE_URL : '');
  return `${base}/${image}`;
}
