"use client"
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";

const CartContext = createContext();

// The cart badge count, shared by the header and every "Add to cart" button.
// Only a signed-in customer has a cart, so nobody else sends the request.
export const CartProvider = ({ children }) => {
  const { role } = useAuth() ?? {};
  const isCustomer = role === "CUSTOMER";
  const [count, setCartCount] = useState(0);

  const fetchCartCount = useCallback(async () => {
    if (!isCustomer) return;
    try {
      const res = await api.get("/customer/cart/count");
      setCartCount(res.data.count || 0);
    } catch (err) {
      console.error(err);
    }
  }, [isCustomer]);

  // Load the count once when a customer signs in.
  useEffect(() => {
    if (!isCustomer) return;
    let live = true;
    api
      .get("/customer/cart/count")
      .then((res) => live && setCartCount(res.data.count || 0))
      .catch((err) => console.error(err));
    return () => {
      live = false;
    };
  }, [isCustomer]);

  return (
    <CartContext.Provider
      value={{
        // signed out or another role: no badge left over from the last customer
        cartCount: isCustomer ? count : 0,
        setCartCount,
        fetchCartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
