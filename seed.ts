import { initializeApp } from 'firebase/app';
import { getFirestore, collection, writeBatch, doc } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "gen-lang-client-0149050307",
  appId: "1:737437333878:web:c593189f4a1ddcce2ae257",
  apiKey: "AIzaSyBYTl_DN_Ou6y468ZVpn2BY5yFwmBwQal0",
  authDomain: "gen-lang-client-0149050307.firebaseapp.com",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "ai-studio-b9517a38-4d03-468d-96cb-7ff8898c355e");

const categories = {
  "Whisky": ["Hunter's Choice", "Johnnie Walker Red", "Johnnie Walker Black", "Jameson", "Grant's", "Jack Daniel's", "J&B", "Black & White", "Richot"],
  "Gin": ["Gilbey's", "Gordon's", "Tanqueray", "Bombay Sapphire", "Chrome Gin", "Best Gin"],
  "Vodka": ["Smirnoff", "Kibao Vodka", "Gilbey's Vodka", "Safari Vodka", "Absolut"],
  "Brandy": ["Viceroy", "Richot Brandy", "Hennessy", "Martell", "Rémy Martin"],
  "Rum": ["Captain Morgan", "Bacardi", "Kenya Cane", "Safari Rum"],
  "Beer": ["Tusker", "WhiteCap", "Guinness", "Pilsner", "Balozi", "Summit Lager"],
  "Wines": ["Carlo Rossi", "Four Cousins", "Drostdy-Hof", "Nederburg", "Caprice"],
  "Mixers & Soft Drinks": ["Coca-Cola", "Fanta", "Sprite", "Schweppes", "Minute Maid", "Bottled water"]
};

async function seed() {
  const batch = writeBatch(db);
  
  for (const [category, items] of Object.entries(categories)) {
    for (const item of items) {
      const newProductRef = doc(collection(db, 'products'));
      batch.set(newProductRef, {
        name: item,
        brand: item.split(' ')[0], // Best effort derived brand
        category: category,
        sku: `SKU-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
        purchasePrice: Math.floor(Math.random() * 2000) + 150,
        sellingPrice: Math.floor(Math.random() * 2500) + 200,
        currentStock: Math.floor(Math.random() * 50) + 10,
        minStock: 10,
        targetStock: 50,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
  }
  
  await batch.commit();
  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((e) => {
    console.error(e);
    process.exit(1);
});
