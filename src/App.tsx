/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "./lib/AuthContext";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Inventory } from "./pages/Inventory";
import { OCRScanner } from "./pages/OCRScanner";
import { Expenses } from "./pages/Expenses";
import { Shifts } from "./pages/Shifts";
import { LossControl } from "./pages/LossControl";
import { Reports } from "./pages/Reports";
import { Suppliers } from "./pages/Suppliers";
import { Settings } from "./pages/Settings";

import { QRLabels } from "./pages/QRLabels";
import LandingBg from "./assets/images/landing_bg_1781964240534.jpg";

function ProtectedRoute({
  children,
  requireRole,
}: {
  children: React.ReactNode;
  requireRole?: string;
}) {
  const { user, loading, signInWithGoogle } = useAuth();

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#081C24]">
        <div className="text-[#00D4A5] font-bold uppercase tracking-widest text-xs animate-pulse">
          Loading context...
        </div>
      </div>
    );
  if (!user)
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#081C24] relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center z-0 scale-105"
          style={{ backgroundImage: `url(${LandingBg})` }}
        />
        <div className="absolute inset-0 bg-[#081C24]/40 backdrop-blur-sm z-0" />

        <div className="bg-[#1A1F24]/80 border border-[#FFB84C]/20 p-10 rounded-[2rem] flex flex-col items-center text-center max-w-sm w-full z-10 shadow-2xl relative overflow-hidden backdrop-blur-xl">
          {/* Glow effect */}
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-[#00D4A5]/10 blur-[50px] rounded-full point-events-none" />
          <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-[#FFB84C]/10 blur-[50px] rounded-full point-events-none" />

          <div className="mb-10 flex flex-col items-center relative z-10">
            <svg
              className="h-24 w-24 flex-shrink-0 drop-shadow-[0_0_15px_rgba(255,184,76,0.3)]"
              viewBox="0 0 100 120"
              fill="none"
            >
              {/* Main Golden A */}
              <path
                d="M50 5 L10 110 L35 110 L45 85 L65 85 L75 110 L100 110 Z"
                fill="#FFB84C"
              />
              {/* Bottle Cutout */}
              <path
                d="M 45 85 L 45 45 L 48 35 L 48 20 L 52 20 L 52 35 L 55 45 L 55 85 Z"
                fill="#1A1F24"
              />
            </svg>
            <div className="flex flex-col justify-center mt-6">
              <span className="text-4xl font-bold tracking-[0.25em] text-[#FFB84C] font-display leading-none uppercase drop-shadow-md">
                AGAI
              </span>
              <div className="flex items-center justify-center gap-2 mt-4">
                <span className="h-[1px] w-6 bg-[#FFB84C]/50"></span>
                <span className="text-[10px] font-sans font-bold uppercase tracking-[0.4em] text-[#00D4A5] leading-none">
                  TRUE PUB
                </span>
                <span className="h-[1px] w-6 bg-[#FFB84C]/50"></span>
              </div>
            </div>
          </div>

          <p className="text-[#F5F7F9]/60 text-[10px] uppercase tracking-widest font-bold mb-8 text-center max-w-[200px] leading-relaxed relative z-10">
            Real Taste. True Moments.
            <br />
            <span className="text-[#00D4A5]/80 mt-2 block">
              Management Portal
            </span>
          </p>

          <button
            onClick={signInWithGoogle}
            className="w-full py-4 bg-[#00D4A5] text-[#081C24] font-bold text-xs uppercase tracking-[0.2em] rounded-xl hover:bg-white hover:text-[#081C24] transition-all duration-300 shadow-[0_0_20px_rgba(0,212,165,0.2)] hover:shadow-[0_0_30px_rgba(0,212,165,0.4)] transform hover:-translate-y-1 relative z-10"
          >
            Enter Portal
          </button>
        </div>
      </div>
    );
  if (requireRole && user.role !== requireRole) return <Navigate to="/" />;

  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster theme="dark" position="top-right" />
      <Router>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="shifts" element={<Shifts />} />
            <Route path="loss-control" element={<LossControl />} />
            <Route path="reports" element={<Reports />} />
            <Route path="suppliers" element={<Suppliers />} />
            <Route path="settings" element={<Settings />} />
            <Route path="print-qr" element={<QRLabels />} />
            <Route path="scanner/:mode" element={<OCRScanner />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}
