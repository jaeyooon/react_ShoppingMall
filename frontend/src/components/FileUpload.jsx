import React, { useState } from 'react';
import Dropzone from 'react-dropzone';
import axiosInstance from '../utils/axios';
import { getImageUrl } from '../utils/imageUrl';

const FileUpload = ({ onImageChange, images }) => {  // images는 부모컴포넌트 UploadProductPage의 product state에 있는 것을 props로 내려준것!

    const [uploading, setUploading] = useState(false);   // 업로드 중일 때 미리보기 영역에 "업로드 중..." 표시

    const handleDrop = async (files) => {
        let formData = new FormData();

        const config = {
            header: { 'content-type': 'multipart/form-data' }
        }

        formData.append('file', files[0]);

        setUploading(true);
        try {
            const response = await axiosInstance.post('/products/image', formData, config);  // 백엔드에 파일 전달
            onImageChange([...images, response.data.fileName]);  // 원래 있던 이미지 정보 + 백엔드로부터 전달받은 저장한 파일의 이름을 추가해줌 => 프론트엔드 images 배열이 업데이트 됨.
        } catch (error) {
            console.error(error);
        } finally {
            setUploading(false);    // 성공하든 실패하든 업로드가 끝나면 문구 숨김
        }
    }

    const handleDelete = (image) => {
        const currentIndex = images.indexOf(image);     // 클릭한 이미지의 인덱스 반환
        let newImages = [...images];    // state 불변성 지켜주기 위해 원본 복사
        newImages.splice(currentIndex, 1);  // currentIndex로부터 1개를 지워줌.
        onImageChange(newImages);
    }
  
    return (
    <div className='flex gap-4'>

        <Dropzone onDrop={handleDrop}> 
        {({getRootProps, getInputProps}) => (
            <section
                className='min-w-[300px] h-[300px] border flex items-center justify-center'
            >
            <div {...getRootProps()}>
                <input {...getInputProps()} />
                <p className='text-3xl'>+</p>
            </div>
            </section>
        )}
        </Dropzone>

        <div className='flex-grow h-[300px] border flex items-center justify-center overflow-x-scroll overflow-y-hidden'>
            {images.map(image => (      // images는 배열이므로 map으로 하나씩 가져옴
                <div key={image} onClick={() => handleDelete(image)}>    {/* 이미지 클릭해서 클릭한 이미지 이름을 넣어서 함수호출을 통해 이미지 삭제 */}
                    <img 
                        className='min-w-[300px] h-[300px]'
                        src={getImageUrl(image)}  // Cloudinary 주소면 그대로, 파일 이름이면 백엔드 주소를 붙여줌 (utils/imageUrl.js)
                        alt={image}
                   />

                </div>
            ))}

            {uploading &&   // 업로드 중이면 미리보기 영역(기존 이미지들 뒤)에 문구 표시
                <div className='min-w-[300px] h-[300px] flex items-center justify-center text-gray-500'>
                    업로드 중...
                </div>
            }
        </div>

    </div>
  )
}

export default FileUpload