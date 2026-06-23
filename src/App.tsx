import React, { useState } from 'react';

interface LiquorItem {
  id: number;
  brandName: string;
  category: string;
  quantity: number;
  unitPrice: number;
}

function App() {
  const [brandName, setBrandName] = useState('');
  const [category, setCategory] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [items, setItems] = useState<LiquorItem[]>([]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newItem: LiquorItem = {
      id: Date.now(),
      brandName,
      category,
      quantity: parseInt(quantity),
      unitPrice: parseFloat(unitPrice),
    };
    setItems([...items, newItem]);
    setBrandName('');
    setCategory('');
    setQuantity('');
    setUnitPrice('');
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white p-8 rounded-lg shadow-md">
          <h1 className="text-2xl font-bold mb-6">Add Liquor Item</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Brand Name</label>
              <input type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} required className="mt-1 block w-full border border-gray-300 rounded-md p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Category</label>
              <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} required className="mt-1 block w-full border border-gray-300 rounded-md p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Quantity</label>
              <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} required className="mt-1 block w-full border border-gray-300 rounded-md p-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Unit Price</label>
              <input type="number" step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required className="mt-1 block w-full border border-gray-300 rounded-md p-2" />
            </div>
            <button type="submit" className="w-full bg-blue-600 text-white rounded-md p-2 hover:bg-blue-700">Add Item</button>
          </form>
        </div>

        {items.length > 0 && (
          <div className="bg-white p-8 rounded-lg shadow-md">
            <h2 className="text-xl font-bold mb-4">Inventory</h2>
            <ul className="space-y-2">
              {items.map((item) => (
                <li key={item.id} className="border-b pb-2">
                  <span className="font-semibold">{item.brandName}</span> - {item.category} (Qty: {item.quantity}, Price: ${item.unitPrice.toFixed(2)})
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
