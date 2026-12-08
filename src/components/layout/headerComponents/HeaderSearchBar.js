"use client";
import React, { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FaSearch } from "react-icons/fa";
import { LuPackage, LuStore } from "react-icons/lu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const HeaderSearchBar = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const initialType =
    searchParams.get("type") ||
    (pathname.startsWith("/stores") ? "stores" : "products");
  const initialQuery = searchParams.get("q") || "";

  const [searchType, setSearchType] = useState(initialType);
  const [keyword, setKeyword] = useState(initialQuery);

  // searchURL builds the list URL for a search. Filters (category, sort) are kept only when
  // the search stays on the same list; they mean nothing on the other one.
  const searchURL = (type, q) => {
    const basePath = type === "products" ? "/products" : "/stores";
    const params =
      pathname === basePath
        ? new URLSearchParams(searchParams.toString())
        : new URLSearchParams();

    if (q) params.set("q", q);
    else params.delete("q");
    params.set("type", type);
    params.set("page", "1");

    return `${basePath}?${params.toString()}`;
  };

  const handleSearch = () => {
    router.push(searchURL(searchType, keyword.trim()));
  };

  // Switching between products and pharmacies opens that list, with the same keyword.
  const handleTypeChange = (value) => {
    setSearchType(value);
    router.push(searchURL(value, keyword.trim()));
  };

  return (
    <div
      className="
        flex items-center w-full lg:max-w-150 h-10 sm:h-12
        rounded-xl
        bg-white
        border border-gray-200
        overflow-hidden
        transition-all
        focus-within:border-[#F06292]
        focus-within:ring-1 focus-within:ring-[#F06292]
      "
    >
      {/* CATEGORY DROPDOWN */}
      <div className="h-full flex items-center">
        <Select value={searchType} onValueChange={handleTypeChange}>
          <SelectTrigger
            className="
              h-full px-3 sm:px-4
              bg-gray-50/50
              text-[#364153] font-semibold text-xs sm:text-sm
              border-0 border-r border-gray-100
              rounded-none
              focus:ring-0
              flex items-center gap-2
              hover:bg-gray-100/50
              transition-colors
            "
          >
            {/* The SelectValue will automatically show the selected item's text */}
            <SelectValue placeholder="Search Option" />
          </SelectTrigger>

          <SelectContent className="rounded-xl border-gray-100 shadow-xl">
            <SelectItem
              value="products"
              className="cursor-pointer focus:bg-pink-50 focus:text-[#F06292]"
            >
              <div className="flex items-center gap-2">
                <LuPackage className="text-[#F06292]" />
                <span>Products</span>
              </div>
            </SelectItem>

            <SelectItem
              value="stores"
              className="cursor-pointer focus:bg-pink-50 focus:text-[#F06292]"
            >
              <div className="flex items-center gap-2">
                <LuStore className="text-[#F06292]" />
                <span>Stores</span>
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* INPUT */}
      <input
        type="text"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
        placeholder={
          searchType === "products"
            ? "Search medicines..."
            : "Search pharmacies..."
        }
        className="bg-transparent flex-1 px-3 text-sm sm:text-base text-slate-700 placeholder:text-gray-400 outline-none"
        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
      />

      {/* SEARCH BUTTON */}
      <button
        onClick={handleSearch}
        className="
          h-full px-3 sm:px-3
          flex items-center justify-center
          bg-[#F06292] hover:bg-[#d85581]
          text-white
          transition-colors
        "
        aria-label="Submit Search"
      >
        <FaSearch size={16} />
      </button>
    </div>
  );
};
