import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import useAuth from "../auth/useAuth";

export default function LoginSignup() {
  const [mode, setMode] = useState("login");

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">

      {/* FULLSCREEN VIDEO */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source
          src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
          type="video/mp4"
        />
      </video>

      {/* DARK OVERLAY */}
      <div className="absolute inset-0 bg-black/40"></div>

      {/* CARD */}
      <div className="relative z-10 w-full max-w-md bg-white/90 rounded-2xl shadow-xl p-6 md:p-8">

        {/* TABS */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setMode("login")}
            className={`flex-1 px-3 py-2 rounded-xl border text-sm font-semibold ${
              mode === "login"
                ? "bg-sky-100 border-sky-300 text-sky-800"
                : "bg-slate-50 border-slate-200 text-slate-700"
            }`}
          >
            Login
          </button>

          <button
            onClick={() => setMode("signup")}
            className={`flex-1 px-3 py-2 rounded-xl border text-sm font-semibold ${
              mode === "signup"
                ? "bg-sky-100 border-sky-300 text-sky-800"
                : "bg-slate-50 border-slate-200 text-slate-700"
            }`}
          >
            Signup
          </button>
        </div>

        {/* FORMS */}
        {mode === "login" ? <LoginForm /> : <SignupForm onSwitch={() => setMode("login")} />}
      </div>

      {/* ICONS LEFT */}
      <div className="absolute bottom-4 left-4 flex flex-col gap-3 text-5xl md:text-6xl drop-shadow-lg z-10">
        <span className="animate-bounce">🛒</span>
        <span>🥦</span>
        <span className="animate-bounce">🍎</span>
      </div>

      {/* ICONS RIGHT */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-3 text-5xl md:text-6xl drop-shadow-lg z-10">
        <span className="animate-bounce">🔎</span>
        <span>💳</span>
        <span className="animate-bounce">📦</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------
     LOGIN FORM (Your logic, Tailwind UI)
-------------------------------------------------------*/
function LoginForm() {
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();

  const redirectTo = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await login(email.trim(), password);
      nav(redirectTo, { replace: true }); // 🔥 Login → Search.jsx
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold mb-1 text-black">Welcome back</h2>

      <label className="text-sm text-black">
        Email
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 
                     focus:border-sky-400 focus:ring-2 focus:ring-sky-200 outline-none"
        />
      </label>

      <label className="text-sm text-black">
        Password
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 
                     focus:border-sky-400 focus:ring-2 focus:ring-sky-200 outline-none"
        />
      </label>

      {error && (
        <div className="bg-red-100 text-red-700 px-3 py-2 rounded-xl text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        className="mt-2 w-full rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 text-sm shadow"
      >
        Login
      </button>
    </form>
  );
}

/* ------------------------------------------------------
     SIGNUP FORM (Your logic, Tailwind UI)
-------------------------------------------------------*/
function SignupForm({ onSwitch }) {
  const { signup } = useAuth();
  const nav = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      return setError("Password must be at least 6 characters");
    }
    if (password !== confirm) {
      return setError("Passwords do not match");
    }

    try {
      await signup(email.trim(), password);
      nav("/", { replace: true }); // 🔥 Signup → Search.jsx
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold mb-1 text-black">Create account</h2>

      <label className="text-sm text-black">
        Email
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2
                     focus:border-sky-400 focus:ring-2 focus:ring-sky-200 outline-none"
        />
      </label>

      <label className="text-sm text-black">
        Password
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2
                     focus:border-sky-400 focus:ring-2 focus:ring-sky-200 outline-none"
        />
      </label>

      <label className="text-sm text-black">
        Confirm password
        <input
          type="password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2
                     focus:border-sky-400 focus:ring-2 focus:ring-sky-200 outline-none"
        />
      </label>

      {error && (
        <div className="bg-red-100 text-red-700 px-3 py-2 rounded-xl text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        className="mt-2 w-full rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold py-3 text-sm shadow"
      >
        Sign up
      </button>

      <button
        type="button"
        onClick={onSwitch}
        className="mt-1 text-sm text-sky-600 hover:text-sky-700"
      >
        Already have an account? Login
      </button>
    </form>
  );
}
