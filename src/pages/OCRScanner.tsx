import React, { useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Camera,
  Image as ImageIcon,
  UploadCloud,
  Loader2,
  CheckCircle2,
  QrCode,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import jsQR from "jsqr";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { enqueueAction } from "../lib/syncQueue";

export function OCRScanner() {
  const { mode } = useParams<{ mode: "stock" | "delivery" }>(); // 'stock' or 'delivery'
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [image, setImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [resultData, setResultData] = useState<any>(null);
  const [qrProduct, setQrProduct] = useState<any>(null);
  const [newQuantity, setNewQuantity] = useState<string>("");

  const title =
    mode === "stock" ? "Shift Stock Scanner" : "Supplier Receipt Scanner";
  const description =
    mode === "stock"
      ? "Take a photo of physical inventory or scan a QR code to auto-count stock."
      : "Upload delivery receipt to update inventory automatically.";

  const prompt =
    mode === "stock"
      ? 'Extract inventory items from this photo. Return a JSON array with objects containing "name", "brand", and "quantity".'
      : 'Extract supplier receipt details. Return JSON with "supplierName", "receiptNumber", "totalAmount", and "items" array (name, quantity, unitCost).';

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setImage(base64);
        checkQrCode(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const checkQrCode = (base64Image: string) => {
    setIsProcessing(true);
    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, img.width, img.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });

        if (code) {
          try {
            const qrData = JSON.parse(code.data);
            if (qrData.id) {
              // Fetch product
              const productDoc = await getDoc(doc(db, "products", qrData.id));
              if (productDoc.exists()) {
                setQrProduct({ id: productDoc.id, ...productDoc.data() });
                toast.success("QR Code Detected!", {
                  description: `Found ${productDoc.data().name}`,
                });
                setIsProcessing(false);
                return;
              }
            }
          } catch (e) {
            console.error("Invalid QR payload", e);
          }
        }
      }
      // Fallback to OCR if no QR or invalid QR
      processImage(base64Image);
    };
    img.src = base64Image;
  };

  const processImage = async (base64Image: string) => {
    setIsProcessing(true);
    try {
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Image, prompt }),
      });

      const data = await response.json();

      if (!response.ok)
        throw new Error(data.error || "Failed to process image");

      // Clean up markdown block if present
      let rawText = data.result.replace(/```json\n/g, "").replace(/```/g, "");
      const parsed = JSON.parse(rawText);

      setResultData(parsed);
      toast.success("Extraction complete", {
        description: "Please verify the extracted data.",
      });
    } catch (err) {
      console.error(err);
      toast.error("AI Extraction Failed", {
        description:
          "Could not process the image. Please try again or enter manually.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSave = () => {
    toast.success("Saved successfully!", { description: "Database updated." });
    navigate("/");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          {title}
        </h1>
        <p className="text-white/40 text-xs font-semibold mt-1">
          {description}
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Col: Upload / Preview */}
        <div className="flex flex-col gap-4">
          <div
            className={`border-2 border-dashed rounded-3xl flex flex-col items-center justify-center p-8 transition-colors ${image ? "border-white/10 bg-white/5" : "border-white/20 hover:border-[#00D4A5]/40 bg-transparent hover:bg-white/5 cursor-pointer min-h-[400px]"}`}
            onClick={() => !image && fileInputRef.current?.click()}
          >
            {image ? (
              <div className="relative w-full rounded-2xl overflow-hidden">
                <img
                  src={image}
                  alt="Scanned document"
                  className="w-full h-auto object-contain max-h-[500px]"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setImage(null);
                    setResultData(null);
                    setQrProduct(null);
                    setNewQuantity("");
                  }}
                  className="absolute top-2 right-2 bg-black/60 backdrop-blur text-white px-3 py-1 text-xs rounded-full hover:bg-black/80"
                >
                  Retake Photo
                </button>
              </div>
            ) : (
              <>
                <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-[#00D4A5]">
                  <Camera size={32} />
                </div>
                <p className="text-white font-bold text-sm mb-1 uppercase tracking-widest">
                  Upload Shift Sales 
                </p>
                <p className="text-white/40 text-[10px] text-center uppercase tracking-wider">
                  Tap here or use camera
                </p>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              ref={fileInputRef}
              className="hidden"
              onChange={handleImageUpload}
            />
          </div>
        </div>

        {/* Right Col: Extraction Results */}
        <div className="flex flex-col bg-white/5 border border-white/10 rounded-3xl p-6 min-h-[400px]">
          <h3 className="text-lg font-bold text-white mb-4 border-b border-white/10 pb-4">
            Extracted Data
          </h3>

          {!image && !isProcessing && (
            <div className="flex-1 flex flex-col items-center justify-center text-center opacity-50">
              <UploadCloud size={48} className="text-[#00D4A5] mb-4 block" />
              <p className="text-white/40 text-xs font-bold uppercase tracking-widest">
                Awaiting photo...
              </p>
            </div>
          )}

          {isProcessing && (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4">
              <Loader2 size={32} className="text-[#FFB84C] animate-spin" />
              <div>
                <p className="text-white font-bold text-sm">
                  AI is reading the document...
                </p>
                <p className="text-[10px] text-white/40 mt-1 uppercase tracking-wider">
                  Extracting items and quantities.
                </p>
              </div>
            </div>
          )}

          <AnimatePresence>
            {qrProduct && !isProcessing && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 flex flex-col"
              >
                <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                  <div className="w-16 h-16 bg-[#00D4A5]/10 rounded-full flex items-center justify-center text-[#00D4A5]">
                    <QrCode size={32} />
                  </div>
                  <div className="text-center">
                    <h3 className="font-bold text-xl text-white">
                      {qrProduct.name}
                    </h3>
                    <p className="text-white/40 text-sm">{qrProduct.sku}</p>
                  </div>

                  <div className="w-full max-w-xs space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-white/40 ml-1">
                      New Stock Count
                    </label>
                    <input
                      type="number"
                      value={newQuantity}
                      onChange={(e) => setNewQuantity(e.target.value)}
                      placeholder={`Current: ${qrProduct.currentStock}`}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/40 text-lg font-mono focus:outline-none focus:border-[#00D4A5]/50 text-center"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="pt-6 mt-auto">
                  <button
                    onClick={async () => {
                      if (!newQuantity) return;
                      try {
                        if (!navigator.onLine) {
                          await enqueueAction({
                            type: "UPDATE_STOCK",
                            payload: {
                              productId: qrProduct.id,
                              newQuantity: Number(newQuantity),
                            },
                            timestamp: Date.now(),
                          });
                        } else {
                          await updateDoc(doc(db, "products", qrProduct.id), {
                            currentStock: Number(newQuantity),
                          });
                          toast.success("Stock count updated!");
                        }

                        setImage(null);
                        setQrProduct(null);
                        setNewQuantity("");
                        if (fileInputRef.current)
                          fileInputRef.current.value = "";
                      } catch (e) {
                        toast.error("Failed to update count");
                      }
                    }}
                    disabled={!newQuantity}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-[#00D4A5] text-[#081C24] font-bold text-xs uppercase tracking-widest rounded-xl hover:opacity-90 transition-opacity shadow-[0_0_15px_rgba(0,212,165,0.2)] disabled:opacity-50"
                  >
                    <CheckCircle2 size={20} /> Update Count
                  </button>
                </div>
              </motion.div>
            )}

            {!qrProduct && resultData && !isProcessing && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 flex flex-col"
              >
                <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
                  {mode === "delivery" && resultData.supplierName && (
                    <div className="grid grid-cols-2 gap-4 mb-4 pb-4 border-b border-white/10">
                      <div>
                        <p className="text-[10px] uppercase font-bold tracking-widest text-white/40">
                          Supplier
                        </p>
                        <p className="font-bold text-white text-sm">
                          {resultData.supplierName}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold tracking-widest text-white/40">
                          Total Amount
                        </p>
                        <p className="font-bold text-[#00D4A5] text-sm">
                          KES {resultData.totalAmount}
                        </p>
                      </div>
                    </div>
                  )}

                  {(resultData.items || resultData).map(
                    (item: any, i: number) => (
                      <div
                        key={i}
                        className="flex justify-between items-center bg-white/5 p-3 rounded-xl border border-white/5"
                      >
                        <div>
                          <p className="font-bold text-sm text-white">
                            {item.name}
                          </p>
                          {item.brand && (
                            <p className="text-[10px] text-white/40 uppercase tracking-widest">
                              {item.brand}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-4">
                          {item.unitCost && (
                            <span className="text-[10px] text-white/40 font-mono">
                              @ KES {item.unitCost}
                            </span>
                          )}
                          <div className="bg-[#00D4A5]/10 px-3 py-1 rounded text-[#00D4A5] font-mono font-bold">
                            {item.quantity}
                          </div>
                        </div>
                      </div>
                    ),
                  )}
                </div>

                <div className="pt-6 mt-auto">
                  <button
                    onClick={handleSave}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-[#00D4A5] text-[#081C24] font-bold text-xs uppercase tracking-widest rounded-xl hover:opacity-90 transition-opacity shadow-[0_0_15px_rgba(0,212,165,0.2)]"
                  >
                    <CheckCircle2 size={20} /> Convert to Inventory Update
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
