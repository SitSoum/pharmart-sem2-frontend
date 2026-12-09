import { renderStars } from "@/components/ProductDetail/productHelpers";

// ProductReviews lists a product's reviews under its page, each with its own star rating.
export default function ProductReviews({ reviews = [] }) {
  return reviews.map((r, i) => (
    <div key={`${r.id || i}`} className="flex gap-3 py-4 px-4 border-b border-gray-100">
      {/* Avatar */}
      <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-500">
        {r.customer_name?.charAt(0) || "U"}
      </div>

      {/* Content */}
      <div className="flex-1">
        {/* Header */}
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold text-gray-800">{r.customer_name || "Anonymous"}</span>

          {/* This review's rating (it showed the product's average before) */}
          <div className="flex items-center">{renderStars(r.rating)}</div>

          {/* Time */}
          {r.created_at && (
            <span className="text-gray-400 text-xs">
              • {new Date(r.created_at).toLocaleDateString()}
            </span>
          )}
        </div>

        {/* Comment */}
        <p className="text-sm text-gray-700 mt-1 leading-relaxed">{r.review}</p>
      </div>
    </div>
  ));
}
