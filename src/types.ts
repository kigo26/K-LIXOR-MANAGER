export interface User {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'manager' | 'attendant';
}

export interface Product {
  id: string;
  name: string;
  category: string;
  brand: string;
  sku: string;
  barcode: string;
  unitType: string;
  currentStock: number;
  sellingPrice: number;
  buyingPrice: number;
  minStock: number;
  targetStock: number;
  status: 'active' | 'inactive';
}

export interface Shift {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // ISO String
  endTime?: string;
  attendantId: string;
  status: 'open' | 'closed';
}

export interface Expense {
  id: string;
  amount: number;
  category: string;
  date: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  addedBy: string;
  receiptImage?: string;
}

export interface Delivery {
  id: string;
  supplier: string;
  receiptNumber: string;
  date: string;
  items: { productId: string; quantity: number; unitCost: number }[];
  totalAmount: number;
  status: 'pending' | 'completed';
}

export interface StockCount {
  id: string;
  shiftId: string;
  type: 'opening' | 'closing';
  attendantId: string;
  date: string;
  items: { productId: string; expectedQuantity: number; countedQuantity: number }[];
  imageUrl?: string;
  notes?: string;
}

declare module "*.jpg";
declare module "*.png";
declare module "*.jpeg";
declare module "*.svg";
