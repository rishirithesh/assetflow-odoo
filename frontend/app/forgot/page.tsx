"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast.error("Please enter your email");
      return;
    }
    // Mock successful reset trigger
    setSubmitted(true);
    toast.success("Password reset instructions sent!");
  };

  return (
    <div className="flex-1 flex items-center justify-center min-h-screen bg-zinc-950 px-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-8">
          <div className="h-12 w-12 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white text-2xl shadow-lg mb-4">
            AF
          </div>
          <h2 className="text-2xl font-bold text-zinc-100 tracking-tight">Forgot password?</h2>
          <p className="text-zinc-400 text-sm mt-1 text-center">
            {submitted 
              ? "Check your inbox for a link to reset your password." 
              : "Enter your email address and we'll send you recovery details."}
          </p>
        </div>

        {!submitted ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-850 rounded-lg px-4 py-2.5 text-zinc-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                placeholder="name@company.com"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm py-3 rounded-lg shadow-lg hover:shadow-indigo-600/10 active:scale-[0.98] transition-all duration-150"
            >
              Send Reset Link
            </button>
          </form>
        ) : (
          <div className="text-center">
            <button
              onClick={() => setSubmitted(false)}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
            >
              Re-enter email address
            </button>
          </div>
        )}

        <div className="mt-8 text-center text-sm text-zinc-500 border-t border-zinc-800 pt-6">
          <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
