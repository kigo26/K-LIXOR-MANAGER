import { collection, getDocs, query, limit } from 'firebase/firestore';
import { db } from './firebase';
import { Product } from '../types';

export interface StockLevelsResult {
  lowStockItems: Product[];
  lowStockCount: number;
  stockValue: number;
  totalProducts: number;
}

export async function checkStockLevels(): Promise<StockLevelsResult> {
  try {
    const q = query(collection(db, 'products'), limit(100));
    const snapshot = await getDocs(q);
    
    let stockValue = 0;
    let lowStockCount = 0;
    const lowStockItems: Product[] = [];
    
    snapshot.forEach(doc => {
      const p = doc.data() as Product;
      stockValue += (p.currentStock * p.sellingPrice);
      if (p.currentStock <= p.minStock) {
        lowStockCount++;
        lowStockItems.push(p);
      }
    });
    
    return {
      lowStockItems,
      lowStockCount,
      stockValue,
      totalProducts: snapshot.size
    };
  } catch (error) {
    console.error("Error checking stock levels:", error);
    throw error;
  }
}
