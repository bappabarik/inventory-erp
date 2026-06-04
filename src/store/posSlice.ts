// src/store/posSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface CartItem {
  productId: string;
  batchId: string;
  name: string;
  batchNumber: string;
  quantity: number;
  mrp: number;
  salePrice: number;
  gstRate: number; // e.g., 18 for 18%
  expiryDate: string;
}

interface POSState {
  cart: CartItem[];
  customerName: string;
  customerGstin: string;
}

const initialState: POSState = {
  cart: [],
  customerName: 'Cash Customer',
  customerGstin: '',
};

export const posSlice = createSlice({
  name: 'pos',
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<Omit<CartItem, 'quantity'>>) => {
      const existingIndex = state.cart.findIndex(
        (item) => item.batchId === action.payload.batchId
      );
      if (existingIndex > -1) {
        state.cart[existingIndex].quantity += 1;
      } else {
        state.cart.push({ ...action.payload, quantity: 1 });
      }
    },
    updateQuantity: (state, action: PayloadAction<{ batchId: string; quantity: number }>) => {
      const item = state.cart.find((item) => item.batchId === action.payload.batchId);
      if (item && action.payload.quantity > 0) {
        item.quantity = action.payload.quantity;
      }
    },
    removeFromCart: (state, action: PayloadAction<string>) => {
      state.cart = state.cart.filter((item) => item.batchId !== action.payload);
    },
    clearCart: (state) => {
      state.cart = [];
    },
    setCustomerDetails: (state, action: PayloadAction<{ name: string; gstin: string }>) => {
      state.customerName = action.payload.name;
      state.customerGstin = action.payload.gstin;
    },
  },
});

export const { addToCart, updateQuantity, removeFromCart, clearCart, setCustomerDetails } = posSlice.actions;
export default posSlice.reducer;