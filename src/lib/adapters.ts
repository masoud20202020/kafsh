import type { ApiProduct, ApiReview, ApiQuestion } from './api';
import type { DepartmentKey, Product, ProductReview, ProductQuestion } from '../data/catalog';

/** The existing storefront components are typed against `Product`.
 *  This adapter maps the API payload into that shape so every
 *  presentational component keeps working unchanged. */
export function toProduct(api: ApiProduct): Product {
  return {
    id: api.id,
    sku: api.sku,
    title: api.title,
    brand: api.brand,
    brandEn: api.brandEn,
    department: (api.department as DepartmentKey) || 'women',
    category: api.category,
    price: api.price,
    originalPrice: api.originalPrice,
    discountPercent: api.discountPercent,
    image: api.image,
    gallery: api.gallery,
    imagePosition: api.imagePosition,
    colors: api.colors || [],
    sizes: api.sizes || [],
    sizeChartType: (api.sizeChartType as Product['sizeChartType']) || 'apparel',
    isShegeftAviz: api.isShegeftAviz,
    isNew: api.isNew,
    isDesigner: api.isDesigner,
    remainingStock: api.remainingStock,
    seller: api.seller,
    rating: api.rating,
    reviewCount: api.reviewCount,
    fitMatchPercent: api.fitMatchPercent,
    description: api.description,
    material: api.material,
    specs: api.specs,
    careInstructions: api.careInstructions,
    reviews: api.reviews?.map(toReview),
    questions: api.questions?.map(toQuestion),
  };
}

export function toReview(review: ApiReview): ProductReview {
  return {
    id: review.id,
    author: review.author,
    date: review.date,
    rating: review.rating,
    verifiedBuyer: review.verifiedBuyer,
    fit: (review.fit as ProductReview['fit']) || 'متناسب با سایز',
    title: review.title,
    comment: review.comment,
    helpfulCount: review.helpfulCount,
  };
}

export function toQuestion(question: ApiQuestion): ProductQuestion {
  return {
    id: question.id,
    author: question.author,
    question: question.question,
    answer: question.answer,
    answeredBy: question.answeredBy,
  };
}

export const toProducts = (list: ApiProduct[] = []) => list.map(toProduct);
