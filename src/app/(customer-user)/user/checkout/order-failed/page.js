import React from 'react';
import { XCircle, RefreshCw } from 'lucide-react';
import Link from 'next/link';

// Shown when placing a pay-at-shop order fails. Card payment errors stay on the checkout page,
// next to the card form, so nothing here was charged.
const OrderFailed = () => {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#fcfdfe] px-4 text-center">
      <div className="max-w-xl animate-in fade-in slide-in-from-bottom-4 duration-500">

        {/* Error Icon */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 bg-red-100 rounded-full blur-xl opacity-40 scale-150"></div>
            <div className="relative bg-red-50 p-5 rounded-full">
              <XCircle size={64} className="text-red-500" strokeWidth={1.5} />
            </div>
          </div>
        </div>

        {/* Messaging */}
        <header className="space-y-4">
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800">
            We couldn&apos;t place your order
          </h1>
          <div className="space-y-2">
            <p className="text-slate-500 font-medium">
              Your checkout may have expired or an item changed. Your cart still has your items.
            </p>
            <p className="text-gray-400 text-sm">
              Nothing was charged.
            </p>
          </div>
        </header>

        {/* Action */}
        <nav className="mt-10 flex justify-center">
          <Link
            href="/user/cart"
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-pink-500 hover:bg-pink-600 text-white font-bold px-10 py-3.5 rounded-2xl transition-all shadow-lg shadow-pink-100"
          >
            <RefreshCw size={18} /> Back to cart
          </Link>
        </nav>

      </div>
    </main>
  );
};

export default OrderFailed;
