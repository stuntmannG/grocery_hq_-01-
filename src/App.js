// src/App.js
import React from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import LoginSignup from "./pages/LoginSignup.jsx";
import Search from "./pages/Search.jsx";


import useAuth from "./auth/useAuth";

// (optional) auth gate
function RequireAuth({ children }) {
  const { user } = useAuth();
  const loc = useLocation();
  return user ? children : <Navigate to="/login" replace state={{ from: loc }} />;
}

export default function App() {
  return (
  <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
    {/* Main content area for your routes */}
    <div className="flex-1">
      <Routes>
        <Route
          path="/"
          element={
            <RequireAuth>
              <Search />
            </RequireAuth>
          }
        />
        <Route
          path="/search"
          element={
            <RequireAuth>
              <Search />
            </RequireAuth>
          }
        />
        <Route path="/login" element={<LoginSignup />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>

    {/* Corner icons using Tailwind for layout */}
    <div className="fixed bottom-4 left-4 flex gap-3 text-6xl drop-shadow-lg">
      <span className="animate-bounce">🔎</span>
      <span>🛒</span>
      <span className="animate-bounce">🔎</span>
    </div>

    <div className="absolute bottom-4 right-4 flex flex-col gap-3 text-6xl drop-shadow-lg z-10">
  <span className="animate-bounce">🥦</span>
  <span>💳</span>
  <span className="animate-bounce">🍎</span>
</div>
  </div>
);
}
