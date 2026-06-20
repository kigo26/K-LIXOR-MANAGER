import React, { useEffect, useState } from 'react';
import { collection, getDocs, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';
import QRCode from 'react-qr-code';

export function QRLabels() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    const fetchProducts = async () => {
      const q = query(collection(db, 'products'));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(data);
      setTimeout(() => {
        window.print();
      }, 1000);
    };
    fetchProducts();
  }, []);

  return (
    <div className="bg-white text-black min-h-screen p-8 print:p-0">
      <div className="flex justify-between items-center mb-8 print:hidden">
        <h1 className="text-2xl font-bold">Print QR Labels</h1>
        <button onClick={() => window.print()} className="px-4 py-2 bg-black text-white rounded">
          Print Now
        </button>
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 print:grid-cols-4 print:gap-2">
        {products.map(product => {
          const qrData = JSON.stringify({ id: product.id });
          return (
            <div key={product.id} className="border border-gray-300 p-2 flex flex-col items-center text-center rounded print:break-inside-avoid">
              <div className="mb-2 w-full flex justify-center bg-white p-2">
                <QRCode value={qrData} size={100} level="L" />
              </div>
              <p className="font-bold text-xs leading-tight mb-1 truncate w-full">{product.name}</p>
              <p className="text-[10px] text-gray-500 uppercase">{product.category}</p>
              <p className="text-[10px] text-gray-400 font-mono mt-1">{product.sku}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
