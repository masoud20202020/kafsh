/** Shown while a product page is being fetched (direct link / refresh). */
export function ProductPageSkeleton() {
  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-8 animate-pulse" aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری محصول</span>
      <div className="h-3 w-48 bg-[#EFEFEF] mb-6" />
      <div className="grid lg:grid-cols-2 gap-10">
        <div className="space-y-3">
          <div className="aspect-[4/5] bg-[#F2F2F2]" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="w-16 h-20 bg-[#F6F6F6]" />
            ))}
          </div>
        </div>
        <div className="space-y-4 pt-2">
          <div className="h-3 w-24 bg-[#EFEFEF]" />
          <div className="h-6 w-3/4 bg-[#F2F2F2]" />
          <div className="h-6 w-1/2 bg-[#F2F2F2]" />
          <div className="h-10 w-40 bg-[#EFEFEF]" />
          <div className="h-24 w-full bg-[#F7F7F7]" />
          <div className="h-12 w-full bg-[#111111]/10" />
        </div>
      </div>
    </div>
  );
}
