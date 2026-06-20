import React, { useState, useEffect, useRef } from "react";
import {
  collection,
  addDoc,
  getDocs,
  query,
  limit,
  updateDoc,
  doc,
  where,
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../lib/firebase";
import { enqueueAction } from "../lib/syncQueue";
import { useAuth } from "../lib/AuthContext";
import {
  Clock,
  Calendar,
  CheckCircle2,
  Play,
  Square,
  Camera,
  UploadCloud,
  Loader2,
  MessageSquare,
  X,
  Send,
  List,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  DollarSign,
  TrendingDown
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";

export interface Shift {
  id: string;
  date: string;
  openedAt: string;
  closedAt?: string;
  openedBy: string;
  status: "open" | "closed";
  initialStockImageUrl?: string;
  closingStockImageUrl?: string;
  initialStockData?: any;
  systemOpeningStock?: { id: string; qty: number; buyingPrice: number; sellingPrice: number; name: string }[];
  systemClosingStock?: { id: string; qty: number; buyingPrice: number; sellingPrice: number; name: string }[];
  recordedSales?: number;
  handoverNotes?: {
    id: string;
    text: string;
    timestamp: string;
    addedBy: string;
  }[];
}

export function Shifts() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [showOpenShift, setShowOpenShift] = useState(false);
  const [closingShiftId, setClosingShiftId] = useState<string | null>(null);
  const [recordedSalesInput, setRecordedSalesInput] = useState("");
  const [activeShiftExpenses, setActiveShiftExpenses] = useState<number>(0);

  // New Shift State
  const [shiftDate, setShiftDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [initialImage, setInitialImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultData, setResultData] = useState<any>(null);

  // Handover Log State
  const [activeHandoverShift, setActiveHandoverShift] = useState<Shift | null>(
    null,
  );
  const [noteText, setNoteText] = useState("");

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    fetchShifts();
  }, []);

  const fetchShifts = async () => {
    try {
      const q = query(collection(db, "shifts"), limit(50));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(
        (d) => ({ id: d.id, ...d.data() }) as Shift,
      );
      data.sort(
        (a, b) =>
          new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime(),
      );
      setShifts(data);
    } catch (err) {
      console.error("Error fetching shifts", err);
      handleFirestoreError(err, OperationType.GET, "shifts");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setInitialImage(base64);
        processOCR(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const processOCR = async (base64Image: string) => {
    setIsProcessing(true);
    try {
      const prompt =
        'Extract inventory items from this opening stock photo. Return a JSON array with objects containing "name", "brand", and "quantity".';
      const response = await fetch("/api/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Image, prompt }),
      });

      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Failed to process image");

      let rawText = data.result.replace(/```json\n/g, "").replace(/```/g, "");
      const parsed = JSON.parse(rawText);

      setResultData(parsed);
      toast.success("Extraction complete", {
        description: "Opening stock counted.",
      });
    } catch (err) {
      console.error(err);
      toast.error("AI Extraction Failed", {
        description: "Could not process the image.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenShift = async () => {
    if (!shiftDate) return;

    setIsSubmitting(true);
    try {
      const productsSnap = await getDocs(collection(db, "products"));
      const systemOpeningStock = productsSnap.docs.map(doc => {
         const data = doc.data();
         return {
            id: doc.id,
            name: data.name,
            qty: data.currentStock || 0,
            buyingPrice: data.purchasePrice || data.buyingPrice || 0,
            sellingPrice: data.sellingPrice || 0
         }
      });

      const newShift = {
        date: shiftDate,
        openedAt: new Date().toISOString(),
        openedBy: user?.name || user?.id || "unknown",
        status: "open",
        initialStockImageUrl: initialImage,
        initialStockData: resultData,
        systemOpeningStock,
      };

      const docRef = await addDoc(collection(db, "shifts"), newShift);

      toast.success("Shift opened successfully");
      setShowOpenShift(false);
      setShiftDate(new Date().toISOString().split("T")[0]);
      setInitialImage(null);
      setResultData(null);

      setShifts([{ id: docRef.id, ...newShift } as Shift, ...shifts]);
    } catch (err) {
      console.error("Error opening shift", err);
      toast.error("Failed to open shift");
      handleFirestoreError(err, OperationType.CREATE, "shifts");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmCloseShift = async () => {
    if (!closingShiftId) return;
    setIsSubmitting(true);

    try {
      const productsSnap = await getDocs(collection(db, "products"));
      const systemClosingStock = productsSnap.docs.map(doc => {
         const data = doc.data();
         return {
            id: doc.id,
            name: data.name,
            qty: data.currentStock || 0,
            buyingPrice: data.purchasePrice || data.buyingPrice || 0,
            sellingPrice: data.sellingPrice || 0
         }
      });

      const ref = doc(db, "shifts", closingShiftId);
      const closedAt = new Date().toISOString();
      const updates: Partial<Shift> = { 
         status: "closed", 
         closedAt,
         systemClosingStock,
         recordedSales: Number(recordedSalesInput) || 0
      };
      
      await updateDoc(ref, updates as any);
      
      toast.success("Shift closed with financial snapshot!");
      setShifts(
        shifts.map((s) =>
          s.id === closingShiftId ? { ...s, ...updates } as Shift : s,
        ),
      );
      setClosingShiftId(null);
      setRecordedSalesInput("");
    } catch (err) {
      console.error("Error closing shift", err);
      toast.error("Failed to close shift");
      handleFirestoreError(err, OperationType.UPDATE, `shifts/${closingShiftId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadShiftExpenses = async (shift: Shift) => {
    try {
      const expensesQuery = query(collection(db, "expenses"), where("date", "==", shift.date));
      const expSnap = await getDocs(expensesQuery);
      let total = 0;
      expSnap.docs.forEach(doc => {
         total += (doc.data().amount || 0);
      });
      setActiveShiftExpenses(total);
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenHandover = (shift: Shift) => {
     setActiveHandoverShift(shift);
     setNoteText("");
     if (shift.status === "closed") {
         loadShiftExpenses(shift);
     }
  };

  const handleCloseShiftClick = (id: string) => {
     setClosingShiftId(id);
  };

  const handleAddHandoverNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHandoverShift || !noteText.trim()) return;

    setIsSubmitting(true);
    try {
      const newNote = {
        id: Math.random().toString(36).substring(2, 9),
        text: noteText.trim(),
        timestamp: new Date().toISOString(),
        addedBy: user?.name || user?.email || "Staff Member",
      };

      const updatedNotes = [
        ...(activeHandoverShift.handoverNotes || []),
        newNote,
      ];
      const updatedShift = {
        ...activeHandoverShift,
        handoverNotes: updatedNotes,
      };

      if (!navigator.onLine) {
        await enqueueAction({
          type: "ADD_HANDOVER_NOTE",
          payload: { shiftId: activeHandoverShift.id, note: newNote },
          timestamp: Date.now(),
        });
      } else {
        const ref = doc(db, "shifts", activeHandoverShift.id);
        await updateDoc(ref, { handoverNotes: updatedNotes });
      }

      setActiveHandoverShift(updatedShift);
      setShifts(
        shifts.map((s) => (s.id === activeHandoverShift.id ? updatedShift : s)),
      );
      setNoteText("");
      if (navigator.onLine) {
        toast.success("Note added to handover log");
      }
    } catch (error) {
      console.error("Error adding note", error);
      toast.error("Failed to add note");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderCalendar = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    
    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    
    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="p-2 border border-white/5 bg-white/5 opacity-50 min-h-[100px]" />);
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const dayShifts = shifts.filter(s => s.date === dateStr);
      
      days.push(
        <div key={i} className="p-2 border border-white/10 bg-white/5 min-h-[100px] flex flex-col gap-1 transition-colors hover:bg-white/10">
          <span className="text-xs font-bold text-white/60">{i}</span>
          <div className="flex flex-col gap-1 overflow-y-auto custom-scrollbar flex-1">
            {dayShifts.map(shift => (
              <div 
                key={shift.id} 
                onClick={() => handleOpenHandover(shift)}
                className={`p-1.5 rounded text-[10px] cursor-pointer flex flex-col gap-0.5 ${shift.status === 'open' ? 'bg-[#00D4A5]/10 border border-[#00D4A5]/20' : 'bg-white/10 border border-white/10'}`}
              >
                <div className="flex justify-between items-center">
                  <span className={`font-bold uppercase tracking-wider ${shift.status === 'open' ? 'text-[#00D4A5]' : 'text-white/60'}`}>
                    {shift.status}
                  </span>
                  {shift.handoverNotes && shift.handoverNotes.length > 0 && (
                    <MessageSquare size={10} className="text-white/40" />
                  )}
                </div>
                <span className="text-white truncate">{shift.openedBy}</span>
                {shift.closedAt && (
                   <span className="text-white/40">
                     Closed: {new Date(shift.closedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                   </span>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }
    
    return (
      <div className="flex flex-col h-full bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl overflow-hidden p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-white uppercase tracking-widest">{monthNames[month]} {year}</h2>
          <div className="flex gap-2">
            <button 
              onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors"
            >
              <ChevronLeft size={16} />
            </button>
            <button 
              onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white transition-colors"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 flex-1 min-h-0 overflow-y-auto">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
            <div key={d} className="text-center text-[10px] font-bold text-white/40 uppercase tracking-widest py-2">
              {d}
            </div>
          ))}
          {days}
        </div>
      </div>
    );
  };

  const renderFinancialSummary = () => {
     if (!activeHandoverShift || activeHandoverShift.status !== "closed" || !activeHandoverShift.systemOpeningStock || !activeHandoverShift.systemClosingStock) {
         return null;
     }

     let expectedSales = 0;
     let cogs = 0;

     const openMap = new Map();
     activeHandoverShift.systemOpeningStock.forEach(i => openMap.set(i.id, i));

     activeHandoverShift.systemClosingStock.forEach(closingItem => {
         const openItem = openMap.get(closingItem.id);
         if (openItem) {
             const qtySold = Math.max(0, openItem.qty - closingItem.qty);
             expectedSales += (qtySold * openItem.sellingPrice);
             cogs += (qtySold * openItem.buyingPrice);
         }
     });

     const recorded = activeHandoverShift.recordedSales || 0;
     const variance = recorded - expectedSales;
     const grossProfit = recorded - cogs;
     const netProfit = grossProfit - activeShiftExpenses;

     return (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col gap-4 mb-6">
           <div className="flex justify-between items-center">
               <div className="flex items-center gap-2 text-white font-bold text-sm">
                  <TrendingUp size={16} className="text-[#00D4A5]" />
                  Shift Financials
               </div>
               {activeShiftExpenses > 0 && (
                  <div className="text-[10px] uppercase font-bold tracking-widest text-[#FF5B5B] bg-[#FF5B5B]/10 px-2 py-0.5 rounded-full flex items-center gap-1">
                     <DollarSign size={10} />
                     Exp: {activeShiftExpenses.toLocaleString()}
                  </div>
               )}
           </div>
           
           <div className="grid grid-cols-2 gap-4">
               <div>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Recorded Sales</p>
                  <p className="text-sm font-mono text-white font-bold">KES {recorded.toLocaleString()}</p>
               </div>
               <div>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Expected Sales</p>
                  <p className="text-sm font-mono text-white/80 font-bold">KES {expectedSales.toLocaleString()}</p>
               </div>
           </div>

           <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-4">
               <div>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-1 block">Variance</p>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${variance >= 0 ? "bg-[#00D4A5]/10 text-[#00D4A5]" : "bg-[#FF5B5B]/10 text-[#FF5B5B]"}`}>
                      {variance > 0 ? "+" : ""}KES {variance.toLocaleString()}
                  </span>
               </div>
               <div>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-1 block">Est. COGS</p>
                  <span className="text-xs font-mono text-white/60">
                      KES {cogs.toLocaleString()}
                  </span>
               </div>
           </div>

           <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-4">
               <div>
                  <p className="text-[10px] text-[#00D4A5]/80 uppercase tracking-widest font-bold mb-0.5 block">Gross Profit</p>
                  <p className="text-xl font-mono text-[#00D4A5] font-bold">KES {grossProfit.toLocaleString()}</p>
               </div>
               <div>
                  <p className="text-[10px] text-white/60 uppercase tracking-widest font-bold mb-0.5 block">Net Profit</p>
                  <p className={`text-xl font-mono font-bold ${netProfit >= 0 ? "text-white" : "text-[#FF5B5B]"}`}>KES {netProfit.toLocaleString()}</p>
               </div>
           </div>
        </div>
     );
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto flex flex-col h-full overflow-hidden">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Shift Management
          </h1>
          <p className="text-white/40 text-xs font-semibold mt-1">
            Open and close shifts, initial stock taking
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex bg-white/5 border border-white/10 rounded-xl p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-lg transition-colors ${viewMode === 'list' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white'}`}
            >
              <List size={16} />
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`p-2 rounded-lg transition-colors ${viewMode === 'calendar' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white'}`}
            >
              <CalendarDays size={16} />
            </button>
          </div>

          <button
            onClick={() => setShowOpenShift(!showOpenShift)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all text-sm font-bold shadow-[0_0_15px_rgba(0,212,165,0.2)] ${showOpenShift ? "bg-white/10 text-white shadow-none" : "bg-[#00D4A5] text-[#081C24] hover:opacity-90"}`}
          >
            {showOpenShift ? (
              "Cancel"
            ) : (
              <>
                <Play size={16} /> Open Shift
              </>
            )}
          </button>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
        <AnimatePresence>
          {showOpenShift && (
            <motion.div
              initial={{ opacity: 0, x: -20, width: 0 }}
              animate={{ opacity: 1, x: 0, width: "100%", maxWidth: "400px" }}
              exit={{ opacity: 0, x: -20, width: 0 }}
              className="shrink-0 overflow-y-auto custom-scrollbar"
            >
              <div className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
                <h3 className="text-lg font-bold text-white mb-2">
                  Start a New Shift
                </h3>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">
                    Shift Date
                  </label>
                  <div className="relative">
                    <Calendar
                      className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40 text-white"
                      size={16}
                    />
                    <input
                      type="date"
                      required
                      value={shiftDate}
                      onChange={(e) => setShiftDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-white placeholder:text-white/40 focus:outline-none focus:border-[#00D4A5]/50 transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1 mt-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/40 font-bold ml-1">
                    Opening Stock Photo (OCR)
                  </label>
                  <div
                    onClick={() =>
                      !initialImage && fileInputRef.current?.click()
                    }
                    className={`border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-4 transition-colors ${initialImage ? "border-[#00D4A5]/40 bg-[#00D4A5]/5" : "border-white/20 hover:border-[#00D4A5]/40 hover:bg-white/5 cursor-pointer min-h-[140px]"}`}
                  >
                    {initialImage ? (
                      <div className="flex flex-col items-center relative w-full">
                        <img
                          src={initialImage}
                          alt="Initial stock"
                          className="w-full h-32 object-contain rounded-lg mb-2"
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setInitialImage(null);
                            setResultData(null);
                          }}
                          className="absolute top-1 right-1 bg-black/60 backdrop-blur text-white px-2 py-1 text-[10px] uppercase tracking-widest rounded-full hover:bg-black/80"
                        >
                          Retake
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <Camera className="text-white/40 mb-2" size={24} />
                        <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest text-center">
                          Tap to upload stock photo
                        </span>
                      </div>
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

                {isProcessing && (
                  <div className="flex flex-col items-center justify-center py-4 text-center gap-2">
                    <Loader2
                      size={24}
                      className="text-[#FFB84C] animate-spin"
                    />
                    <p className="text-[10px] text-white/40 uppercase tracking-wider">
                      AI reading stock...
                    </p>
                  </div>
                )}

                {resultData && !isProcessing && (
                  <div className="bg-[#00D4A5]/10 border border-[#00D4A5]/20 rounded-xl p-3 flex items-center gap-2">
                    <CheckCircle2
                      size={16}
                      className="text-[#00D4A5] shrink-0"
                    />
                    <span className="text-xs text-[#00D4A5] font-bold">
                      Successfully extracted{" "}
                      {Array.isArray(resultData)
                        ? resultData.length
                        : resultData.items?.length || 0}{" "}
                      items.
                    </span>
                  </div>
                )}

                <button
                  onClick={handleOpenShift}
                  disabled={isSubmitting || isProcessing}
                  className="w-full mt-4 flex items-center justify-center gap-2 py-3 bg-[#00D4A5] text-[#081C24] font-bold text-xs uppercase tracking-widest rounded-xl hover:opacity-90 transition-opacity shadow-[0_0_15px_rgba(0,212,165,0.2)] disabled:opacity-50"
                >
                  {isSubmitting ? "Opening..." : "Start Shift"}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 overflow-auto relative">
          {viewMode === 'calendar' ? (
            renderCalendar()
          ) : (
             <div className="h-full rounded-3xl border border-white/10 bg-white/5 backdrop-blur-sm relative overflow-auto">
               {loading ? (
                 <div className="flex justify-center items-center h-full text-white/40 font-bold uppercase tracking-widest text-[10px]">
                   Loading shifts...
                 </div>
               ) : (
                 <table className="w-full text-left text-sm whitespace-nowrap">
                   <thead className="bg-[#081C24]/80 text-[10px] uppercase tracking-widest text-white/40 sticky top-0 z-10 backdrop-blur-md">
                     <tr>
                       <th className="px-6 py-4 font-bold">Date & Time</th>
                       <th className="px-6 py-4 font-bold">Opened By</th>
                       <th className="px-6 py-4 font-bold">Status</th>
                       <th className="px-6 py-4 font-bold text-right">Actions</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-white/5">
                     {shifts.length === 0 ? (
                       <tr>
                         <td
                           colSpan={4}
                           className="px-6 py-12 text-center text-white/40"
                         >
                           No shifts recorded.
                         </td>
                       </tr>
                     ) : (
                       shifts.map((shift, i) => (
                         <motion.tr
                           initial={{ opacity: 0 }}
                           animate={{ opacity: 1 }}
                           transition={{ delay: Math.min(i * 0.05, 0.5) }}
                           key={shift.id}
                           className="hover:bg-white/5 transition-colors"
                         >
                           <td className="px-6 py-4">
                             <p className="text-white font-bold">{shift.date}</p>
                             <p className="text-[10px] text-white/40 mt-0.5 uppercase tracking-widest flex items-center gap-1">
                               <Clock size={10} className="text-[#00D4A5]" />
                               {new Date(shift.openedAt).toLocaleTimeString([], {
                                 hour: "2-digit",
                                 minute: "2-digit",
                               })}
                               {shift.closedAt &&
                                 ` - ${new Date(shift.closedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                             </p>
                           </td>
                           <td className="px-6 py-4 text-white/60">
                             {shift.openedBy}
                           </td>
                           <td className="px-6 py-4">
                             <span
                               className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                 shift.status === "open"
                                   ? "bg-[#00D4A5]/10 text-[#00D4A5]"
                                   : "bg-white/10 text-white/60"
                               }`}
                             >
                               {shift.status}
                             </span>
                           </td>
                           <td className="px-6 py-4 text-right whitespace-nowrap">
                             <button
                               onClick={() => handleOpenHandover(shift)}
                               className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold text-white/80 bg-white/10 px-3 py-1.5 rounded-lg hover:bg-white/20 transition-colors mr-2"
                             >
                               <MessageSquare size={10} /> Shift Details
                             </button>
                             {shift.status === "open" ? (
                               <button
                                 onClick={() => handleCloseShiftClick(shift.id)}
                                 className="inline-flex items-center gap-1 text-[10px] uppercase tracking-widest font-bold text-[#FFB84C] bg-[#FFB84C]/10 px-3 py-1.5 rounded-lg hover:bg-[#FFB84C]/20 transition-colors"
                               >
                                 <Square size={10} /> Close Shift
                               </button>
                             ) : (
                               <span className="text-[10px] text-white/40 uppercase tracking-widest">
                                 Completed
                               </span>
                             )}
                           </td>
                         </motion.tr>
                       ))
                     )}
                   </tbody>
                 </table>
               )}
             </div>
          )}
        </div>
      </div>

      {/* Handover Log Modal */}
      <AnimatePresence>
        {activeHandoverShift && (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ x: "100%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-full max-w-md h-full bg-[#081C24] border-l border-white/10 flex flex-col shadow-2xl"
            >
              <div className="flex justify-between items-center px-6 py-4 border-b border-white/10 bg-[#081C24]/80 backdrop-blur-md shrink-0">
                <div>
                  <h2 className="text-white font-bold flex items-center gap-2">
                    <MessageSquare size={18} className="text-[#00D4A5]" />
                    Shift Details & Logs
                  </h2>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1">
                    Shift: {activeHandoverShift.date} • {activeHandoverShift.status}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setActiveHandoverShift(null);
                    setNoteText("");
                  }}
                  className="p-2 rounded-full hover:bg-white/10 text-white/40 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-[#081C24]">
                {renderFinancialSummary()}

                <h3 className="text-xs font-bold text-white/80 uppercase tracking-widest mb-4 flex items-center gap-2 mt-2">
                   <MessageSquare size={12} className="text-white/40" /> Handover Notes
                </h3>

                <div className="space-y-4">
                  {!activeHandoverShift.handoverNotes ||
                  activeHandoverShift.handoverNotes.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center py-6">
                      <MessageSquare size={24} className="text-white/20 mb-3" />
                      <p className="text-white/40 text-sm font-medium">
                        No handover notes yet.
                      </p>
                    </div>
                  ) : (
                    activeHandoverShift.handoverNotes.map((note, i) => (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        key={note.id}
                        className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-2"
                      >
                        <div className="flex justify-between items-start">
                          <span className="text-[10px] font-bold text-[#00D4A5] uppercase tracking-widest bg-[#00D4A5]/10 px-2 py-0.5 rounded-full">
                            {note.addedBy}
                          </span>
                          <span className="text-[10px] text-white/40 font-mono">
                            {new Date(note.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-white/80 text-sm leading-relaxed whitespace-pre-wrap">
                          {note.text}
                        </p>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>

              <div className="p-4 border-t border-white/10 bg-[#081C24] shrink-0">
                <form onSubmit={handleAddHandoverNote} className="flex gap-2">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Type a handover note..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white placeholder:text-white/40 text-sm focus:outline-none focus:border-[#00D4A5]/50 transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting || !noteText.trim()}
                    className="flex items-center justify-center w-10 h-10 rounded-xl bg-[#00D4A5] text-[#081C24] hover:opacity-90 transition-opacity disabled:opacity-50 shrink-0 shadow-[0_0_15px_rgba(0,212,165,0.2)]"
                  >
                    {isSubmitting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={16} />
                    )}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Close Shift Modal */}
      <AnimatePresence>
        {closingShiftId && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-[#081C24] border border-white/10 rounded-3xl p-6 shadow-2xl relative"
            >
              <button
                onClick={() => setClosingShiftId(null)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-white/10 text-white/40 hover:text-white transition-colors"
                disabled={isSubmitting}
              >
                <X size={18} />
              </button>
              
              <h3 className="text-xl font-bold text-white mb-2">Close Shift</h3>
              <p className="text-white/40 text-xs mb-6 max-w-[90%]">
                 Enter the total recorded sales for this shift to automatically calculate variance, gross profit, and net profit.
              </p>

              <div className="space-y-1 mb-8">
                <label className="text-[10px] uppercase tracking-widest text-[#00D4A5] font-bold ml-1">
                   Total Recorded Sales (KES)
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 opacity-40 text-white" size={20} />
                  <input
                    type="number"
                    value={recordedSalesInput}
                    onChange={(e) => setRecordedSalesInput(e.target.value)}
                    placeholder="e.g. 15000"
                    autoFocus
                    className="w-full bg-white/5 border border-white/20 rounded-2xl py-4 pl-12 pr-4 text-white placeholder:text-white/40 font-mono text-xl focus:outline-none focus:border-[#00D4A5]/50 transition-colors shadow-inner"
                  />
                </div>
              </div>

              <button
                onClick={handleConfirmCloseShift}
                disabled={isSubmitting || !recordedSalesInput}
                className="w-full flex items-center justify-center gap-2 py-4 bg-[#FFB84C] text-[#081C24] font-bold text-sm uppercase tracking-widest rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : "Confirm Financials & Close"}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
