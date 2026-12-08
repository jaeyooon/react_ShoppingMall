import React from 'react';
import "react-responsive-carousel/lib/styles/carousel.min.css"; // requires a loader
import { Carousel } from 'react-responsive-carousel';
import { getImageUrl } from '../utils/imageUrl';

const ImageSlider = ({images}) => {     // 부모 컴포넌트인 CardItem으로부터 상품의 이미지를 prop으로 가져옴.
  return (
        <Carousel autoPlay showThumbs={false} infiniteLoop>
            {images.map(image => (  // map 메소드로 하나씩 순회하며 이미지 렌더링
                <div key={image}>
                    <img 
                        src={getImageUrl(image)}     // Cloudinary 주소면 그대로, 파일 이름이면 백엔드 주소를 붙여줌
                        alt={image}
                        className='w-full lg:max-h-[120px] md:max-h-[100px] sm:max-h-[76px]' 
                    />                      
                </div>
            ))}         
        </Carousel>
  )
}

export default ImageSlider