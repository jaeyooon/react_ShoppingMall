import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

const SITE_NAME = 'Smile Tour';
const SITE_URL = import.meta.env.VITE_SITE_URL || '';
const DEFAULT_DESCRIPTION = '그곳이 어디든, Smile Tour :D 전 세계 여행 상품을 한곳에서 만나보세요.';
const DEFAULT_IMAGE = `${SITE_URL}/thumbnail.png`;

/**
 * 페이지별 메타 태그 (title, description, 오픈그래프, 트위터 카드)
 *
 * <Meta title="로그인" />
 * <Meta title={product.title} description={product.description} image={이미지 절대 URL} />
 * <Meta title="장바구니" noIndex />   // 검색엔진에 노출하지 않을 페이지
 *
 * title을 생략하면 사이트 이름(Smile Tour)만 제목으로 사용함.
 */
const Meta = ({ title, description = DEFAULT_DESCRIPTION, image = DEFAULT_IMAGE, noIndex = false }) => {
  const { pathname } = useLocation();

  const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  const url = `${SITE_URL}${pathname}`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      <link rel="canonical" href={url} />

      {/* 오픈그래프 */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />

      {/* 트위터(X) 카드 */}
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
    </Helmet>
  );
};

export default Meta;
