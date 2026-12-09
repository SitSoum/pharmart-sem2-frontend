import { Star } from "lucide-react";

// Dates are compared as Phnom Penh calendar days; the API sends the expiry as Phnom Penh
// midnight written in UTC.
const phnomPenhDay = (value) =>
  new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Phnom_Penh" });

// Expired medicine is not for sale (the API refuses it in the cart and at checkout too).
export const isExpired = (product) =>
  Boolean(product?.expiry_date) && phnomPenhDay(product.expiry_date) < phnomPenhDay(Date.now());

// Older products saved an empty field as the text "null"; show neither.
export const hasValue = (v) => v != null && v !== "" && v !== "null";

export const renderStars = (rating = 0) => {
  return [1, 2, 3, 4, 5].map((i) => {
    const isFilled = i <= Math.floor(rating);
    const isHalf = i - rating <= 0.5 && i > rating;

    return (
      <Star
        key={i}
        size={18}
        className={`${
          isFilled
            ? "text-yellow-400 fill-yellow-400"
            : isHalf
              ? "text-yellow-400 fill-yellow-200"
              : "text-gray-300"
        }`}
      />
    );
  });
};
