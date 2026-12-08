import ProductDetailView from "@/components/ProductDetail/ProductDetailView";

export default async function StoreProductDetailPage({ params }) {
  const { store } = await params;
  return <ProductDetailView storeId={store} />;
}
