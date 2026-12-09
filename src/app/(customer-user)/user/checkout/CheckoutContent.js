"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/axios";

import { Store, Truck, CreditCard, Banknote, Lock } from "lucide-react";
import StripePaymentForm from "@/components/CartPage/StripePaymentForm";

import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import DeliveryAddressPicker from "./DeliveryAddressPicker";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_KEY);

const CheckoutPageContent = () => {
  const searchParams = useSearchParams();
  const router = useRouter();

  const sessionId = searchParams.get("sessionId");

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  const [fulfillment, setFulfillment] = useState("pickup");
  const [payment, setPayment] = useState("online");
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [loadingAddress, setLoadingAddress] = useState(true);
  const [confirming, setConfirming] = useState(false);

  // ---------------- LOAD SESSION ----------------
  useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      setSession(null);
      return;
    }

    const fetchSession = async () => {
      try {
        setLoading(true);

        const res = await api.get(`/customer/checkout/session/${sessionId}`);
        const data = res.data.data;

        setSession(data);

        // ✅ FIX: sync default values to backend if empty
        if (!data.fulfillment_method) {
          await updateSession("fulfillment_method", "pickup");
          setFulfillment("pickup");
        } else {
          setFulfillment(data.fulfillment_method);
        }

        if (!data.payment_method) {
          await updateSession("payment_method", "online");
          setPayment("online");
        } else {
          setPayment(data.payment_method);
        }
      } catch (err) {
        console.error(err);
        setSession(null);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();
  }, [sessionId]);

  // ---------------- GROUP BY STORE ----------------
  const storeList = useMemo(() => {
    if (!session?.items) return [];

    const grouped = session.items.reduce((acc, item) => {
      const storeId = item.owner_id;

      if (!acc[storeId]) {
        acc[storeId] = {
          storeId,
          storeName: item.owner_name,
          items: [],
          total: 0,
        };
      }

      acc[storeId].items.push(item);
      acc[storeId].total += parseFloat(item.line_total);

      return acc;
    }, {});

    return Object.values(grouped);
  }, [session]);

  // ---------------- UPDATE SESSION ----------------
  const updateSession = async (field, value) => {
    try {
      const res = await api.put(`/customer/checkout/session/${sessionId}`, {
        [field]: value,
      });

      setSession(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  // ---------------- CONFIRM CHECKOUT ----------------
  // The result pages replace the checkout in history, so Back does not reopen a used checkout.
  const goToResult = (ok) => {
    router.replace(
      ok
        ? `/user/checkout/order-success?payment=${payment}`
        : "/user/checkout/order-failed",
    );
  };

  // Pay at shop: confirming makes the orders.
  const confirmCheckout = async () => {
    if (!session?.id || confirming) return;
    setConfirming(true);

    if (!session.fulfillment_method) {
      await updateSession("fulfillment_method", fulfillment);
    }
    if (!session.payment_method) {
      await updateSession("payment_method", payment);
    }

    try {
      await api.post(`/customer/checkout/session/${session.id}/confirm`);
      goToResult(true);
    } catch (err) {
      console.error(err?.response?.data?.message || err);
      goToResult(false);
    }
  };

  useEffect(() => {
    if (fulfillment !== "delivery") return;
    setLoadingAddress(true);

    const fetchAddresses = async () => {
      try {
        const res = await api.get(
          "/customer/delivery-address/getDeliveryAddress",
        );

        const data = res.data.data;
        setAddresses(data);

        setLoadingAddress(false);

        // auto select default address
        // The default address, or the only one there is.
        const def =
          data.find((a) => Number(a.is_default) === 1) ||
          (data.length === 1 ? data[0] : null);

        if (def) {
          setSelectedAddress(def.id);

          if (session?.id) {
            // The API copies the address text and its map pin onto the checkout.
            updateSession("delivery_address_id", def.id);
          }
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchAddresses();
  }, [fulfillment, session?.id]); // ✅ IMPORTANT FIX

  // The API works out each pharmacy's delivery fee from the delivery pin ($1 when nearby).
  const feeOf = Object.fromEntries((session?.delivery_fees || []).map((f) => [String(f.owner_id), f]));
  const deliveryFee = fulfillment === "delivery" ? Number(session?.delivery_fee_total || 0) : 0;
  // Delivery needs an address before the customer can pay or confirm.
  const needsAddress = fulfillment === "delivery" && !selectedAddress;
  const grandTotal =
  Number(session?.subtotal || 0) + deliveryFee;
  // ---------------- LOADING ----------------
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-pink-500 font-medium animate-pulse">
          Preparing your checkout...
        </div>
      </div>
    );
  }

  // No session, or one that is used or expired: say so and offer the way on.
  if (!session || session.status !== "active") {
    const placed = session?.status === "completed";
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-800">
            {placed ? "This order is already placed" : "This checkout is no longer open"}
          </h1>
          <p className="text-sm text-slate-500">
            {placed
              ? "You can follow it in your orders."
              : "It may have expired. Start again from your cart."}
          </p>
          <Link
            href={placed ? "/user/orders" : "/user/cart"}
            className="inline-block bg-pink-500 hover:bg-pink-600 text-white font-semibold px-6 py-3 rounded-xl"
          >
            {placed ? "View my orders" : "Back to cart"}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 to-slate-100 py-10 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        <nav aria-label="Breadcrumb" className="text-sm text-slate-400">
          <ol className="flex items-center gap-2">
            <li>
              <Link href="/user/cart" className="hover:text-pink-500">
                Cart
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-slate-600">
              Checkout
            </li>
          </ol>
        </nav>

        {/* HEADER */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h1 className="text-2xl font-bold text-slate-800">Secure Checkout</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review items grouped by pharmacy before confirming order
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* LEFT */}
          <div className="grow space-y-6">
            {/* FULFILLMENT */}
            <section className="bg-white p-6 rounded-2xl border shadow-sm">
              <h2 className="font-bold mb-4">Fulfillment Method</h2>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => {
                    setFulfillment("pickup");
                    updateSession("fulfillment_method", "pickup");
                  }}
                  className={`p-5 rounded-2xl border flex items-center gap-3 ${
                    fulfillment === "pickup"
                      ? "border-pink-500 bg-pink-50"
                      : "border-slate-200"
                  }`}
                >
                  <Store />
                  Pickup
                </button>

                <button
                  onClick={() => {
                    setFulfillment("delivery");
                    updateSession("fulfillment_method", "delivery");
                  }}
                  className={`p-5 rounded-2xl border flex items-center gap-3 ${
                    fulfillment === "delivery"
                      ? "border-pink-500 bg-pink-50"
                      : "border-slate-200"
                  }`}
                >
                  <Truck />
                  Delivery
                </button>
              </div>
            </section>

            {fulfillment === "delivery" && (
              <DeliveryAddressPicker
                loading={loadingAddress}
                addresses={addresses}
                selectedAddress={selectedAddress}
                onSelect={(addr) => {
                  setSelectedAddress(addr.id);
                  updateSession("delivery_address_id", addr.id);
                }}
              />
            )}

            {/* PAYMENT */}
            <section className="bg-white p-6 rounded-2xl border shadow-sm">
              <h2 className="font-bold mb-4">Payment Method</h2>

              <button
                onClick={() => {
                  setPayment("online");
                  updateSession("payment_method", "online");
                }}
                className={`w-full p-5 rounded-2xl border mb-3 flex items-center gap-3 ${
                  payment === "online" ? "border-pink-500 bg-pink-50" : ""
                }`}
              >
                <CreditCard />
                Online Payment
              </button>

              <button
                onClick={() => {
                  setPayment("pay_at_shop");
                  updateSession("payment_method", "pay_at_shop");
                }}
                className={`w-full p-5 rounded-2xl border flex items-center gap-3 ${
                  payment === "pay_at_shop" ? "border-pink-500 bg-pink-50" : ""
                }`}
              >
                <Banknote />
                Pay at Store
              </button>
            </section>
          </div>

          {/* RIGHT */}
          <aside className="lg:w-96">
            <div className="bg-white p-6 rounded-2xl border shadow-md sticky top-8">
              <h2 className="font-bold text-lg mb-4">Order Summary</h2>

              {/* STORES */}
              <div className="space-y-4">
                {storeList.map((store) => (
                  <div
                    key={store.storeId}
                    className="border border-slate-100 rounded-2xl p-4"
                  >
                    {/* STORE HEADER */}
                    <div className="flex justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Store size={16} />
                        <span className="font-semibold text-sm">
                          {store.storeName}
                        </span>
                      </div>

                      <span className="text-sm font-bold">
                        ${store.total.toFixed(2)}
                      </span>
                    </div>

                    {/* ITEMS */}
                    <div className="space-y-2">
                      {store.items.map((item, i) => (
                        <div
                          key={i}
                          className="flex gap-3 border-b pb-2 text-xs text-slate-600"
                        >
                          {/* IMAGE (NEXT IMAGE) */}
                          <div className="w-10 h-10 relative rounded-lg overflow-hidden border">
                            <Image
                              src={
                                item.product_image
                                  ? item.product_image.startsWith("http") ||
                                    item.product_image.includes("amazon")
                                    ? item.product_image
                                    : `${process.env.NEXT_PUBLIC_STORAGE_URL}/storage/${item.product_image}`
                                  : "/placeholder.png"
                              }
                              alt={item.product_name}
                              fill
                              className="object-contain"
                              unoptimized
                            />
                          </div>

                          {/* INFO */}
                          <div className="flex-1">
                            <div className="flex justify-between">
                              <span className="font-medium text-slate-800">
                                {item.product_name}
                              </span>

                              <span className="font-semibold text-slate-900">
                                ${item.line_total}
                              </span>
                            </div>

                            <div className="flex justify-between text-slate-500 mt-1">
                              <span>
                                {item.package_name} • ${item.unit_price}
                              </span>

                              <span>Qty: {item.quantity}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* THIS PHARMACY'S DELIVERY FEE */}
                    {fulfillment === "delivery" && feeOf[String(store.storeId)] && (
                      <div className="flex justify-between pt-2 text-xs text-slate-500">
                        <span>
                          Delivery
                          {feeOf[String(store.storeId)].nearby && (
                            <span className="ml-1 text-pink-500">· Nearby · within a 15 min walk</span>
                          )}
                        </span>
                        <span>${Number(feeOf[String(store.storeId)].fee).toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* TOTAL */}
<div className="mt-4 space-y-2 bg-pink-50 p-4 rounded-xl">

  <div className="flex justify-between text-sm">
    <span>Subtotal</span>
    <span>${Number(session.subtotal).toFixed(2)}</span>
  </div>

  <div className="flex justify-between text-sm">
    <span>Delivery Fee</span>
    <span>
      {deliveryFee > 0
        ? `$${deliveryFee.toFixed(2)}`
        : "Free"}
    </span>
  </div>

  <div className="border-t pt-2 flex justify-between font-bold">
    <span>Total</span>
    <span className="text-pink-600">
      ${grandTotal.toFixed(2)}
    </span>
  </div>

</div>

              {/* CONFIRM */}
              {needsAddress && (
                <p className="text-sm text-amber-700 mt-4">
                  Choose a delivery address first.
                </p>
              )}

              {payment === "online" ? (
                <Elements stripe={stripePromise}>
                  <StripePaymentForm
                    amount={grandTotal}
                    onSuccess={() => goToResult(true)}
                    disabled={needsAddress}
                    sessionId={sessionId}
                  />
                </Elements>
              ) : (
                <button
                  onClick={confirmCheckout}
                  disabled={confirming || needsAddress}
                  className="w-full mt-6 disabled:opacity-60 bg-linear-to-r  from-pink-500 to-pink-600 hover:to-pink-400 text-white py-4 rounded-2xl font-semibold flex items-center justify-center gap-2"
                >
                  <Lock size={16} />
                  {confirming ? "Placing order..." : "Confirm Order"}
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};

export default CheckoutPageContent;
