import React from "react";
import { FaLaptopCode } from "react-icons/fa6";

const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen w-full bg-[#eff6ff] relative flex items-center justify-center p-4 sm:p-6 md:p-10 overflow-hidden font-sans select-none">
      {/* Top-left Dot Grid (5x5) */}
      <div className="absolute top-8 left-8 hidden sm:grid grid-cols-5 gap-2.5 opacity-60 z-0">
        {[...Array(25)].map((_, i) => (
          <div key={i} className="w-1.5 h-1.5 rounded-full bg-blue-400" />
        ))}
      </div>

      {/* Bottom-left Dot Grid (5x5) */}
      <div className="absolute bottom-12 left-8 hidden sm:grid grid-cols-5 gap-2.5 opacity-60 z-10">
        {[...Array(25)].map((_, i) => (
          <div key={i} className="w-1.5 h-1.5 rounded-full bg-blue-300" />
        ))}
      </div>

      {/* Soft floating circles in background */}
      <div className="absolute top-20 left-16 w-36 h-36 rounded-full bg-blue-200/50 blur-2xl pointer-events-none" />
      <div className="absolute top-1/3 right-12 w-52 h-52 rounded-full bg-cyan-200/40 blur-3xl pointer-events-none" />

      {/* Floating 3D Badge Cards & Dashed Paths */}
      {/* Badge: {} Right of Laptop */}
      <div className="absolute top-28 left-[42%] hidden lg:block z-20 animate-bounce duration-[4000ms]">
        <div className="relative">
          <svg className="absolute -left-16 top-6 w-20 h-20 text-blue-300/60 pointer-events-none" fill="none">
            <path d="M0,40 Q40,0 80,40" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
          </svg>
          <div className="w-13 h-13 rounded-2xl bg-white shadow-[0_10px_25px_rgba(37,99,235,0.15)] border border-blue-100 flex items-center justify-center text-blue-600 font-mono font-bold text-xl rotate-12">
            {"{}"}
          </div>
        </div>
      </div>

      {/* Floating Orb middle top */}
      <div className="absolute top-20 left-[34%] hidden lg:block z-0">
        <div className="w-6 h-6 rounded-full bg-blue-400/80 shadow-[0_0_15px_rgba(59,130,246,0.5)]" />
      </div>

      {/* Bottom Layered Purple Liquid Waves */}
      <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none z-0">
        <svg
          className="relative block w-full h-28 sm:h-40 md:h-52"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
        >
          {/* Layer 1 - Soft Lilac */}
          <path
            d="M0,0 C150,90 350,-40 500,50 C650,140 900,10 1200,40 L1200,120 L0,120 Z"
            fill="#dbeafe"
            opacity="0.85"
          />
          {/* Layer 2 - Pastel Purple */}
          <path
            d="M0,30 C200,110 450,10 650,70 C850,130 1050,30 1200,60 L1200,120 L0,120 Z"
            fill="#bfdbfe"
            opacity="0.75"
          />
          {/* Layer 3 - Vibrant Purple */}
          <path
            d="M0,50 C300,120 600,30 850,90 C1050,130 1150,70 1200,80 L1200,120 L0,120 Z"
            fill="#60a5fa"
            opacity="0.65"
          />
          {/* Layer 4 - Rich Violet */}
          <path
            d="M0,75 C250,130 550,60 800,110 C1000,140 1120,90 1200,95 L1200,120 L0,120 Z"
            fill="#2563eb"
            opacity="0.5"
          />
        </svg>
      </div>

      {/* Main Glass Card */}
      <div className="w-full max-w-md bg-white/90 backdrop-blur-xl rounded-[28px] shadow-[0_20px_60px_-15px_rgba(37,99,235,0.15)] border border-white/50 overflow-hidden relative z-10 flex flex-col items-stretch my-auto">
        {/* Form Container */}
        <div className="w-full p-8 sm:p-12 flex flex-col justify-center relative">
           {/* Subtle background highlight for the form */}
           <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-blue-50/50 to-transparent pointer-events-none" />
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
