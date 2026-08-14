import React from "react";

const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen w-full bg-[#faf5ff] relative flex items-center justify-center p-4 sm:p-6 md:p-10 overflow-hidden font-sans select-none">
      {/* Top-left Dot Grid (5x5) */}
      <div className="absolute top-8 left-8 hidden sm:grid grid-cols-5 gap-2.5 opacity-60 z-0">
        {[...Array(25)].map((_, i) => (
          <div key={i} className="w-1.5 h-1.5 rounded-full bg-purple-400" />
        ))}
      </div>

      {/* Bottom-left Dot Grid (5x5) */}
      <div className="absolute bottom-12 left-8 hidden sm:grid grid-cols-5 gap-2.5 opacity-60 z-10">
        {[...Array(25)].map((_, i) => (
          <div key={i} className="w-1.5 h-1.5 rounded-full bg-purple-300" />
        ))}
      </div>

      {/* Soft floating circles in background */}
      <div className="absolute top-20 left-16 w-36 h-36 rounded-full bg-purple-200/50 blur-2xl pointer-events-none" />
      <div className="absolute top-1/3 right-12 w-52 h-52 rounded-full bg-fuchsia-200/40 blur-3xl pointer-events-none" />

      {/* Floating 3D Badge Cards & Dashed Paths */}
      {/* Badge: {} Right of Laptop */}
      <div className="absolute top-28 left-[42%] hidden lg:block z-20 animate-bounce duration-[4000ms]">
        <div className="relative">
          <svg className="absolute -left-16 top-6 w-20 h-20 text-purple-300/60 pointer-events-none" fill="none">
            <path d="M0,40 Q40,0 80,40" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
          </svg>
          <div className="w-13 h-13 rounded-2xl bg-white shadow-[0_10px_25px_rgba(124,58,237,0.15)] border border-purple-100 flex items-center justify-center text-purple-600 font-mono font-bold text-xl rotate-12">
            {"{}"}
          </div>
        </div>
      </div>

      {/* Floating Orb middle top */}
      <div className="absolute top-20 left-[34%] hidden lg:block z-0">
        <div className="w-6 h-6 rounded-full bg-purple-400/80 shadow-[0_0_15px_rgba(168,85,247,0.5)]" />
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
            fill="#f3e8ff"
            opacity="0.85"
          />
          {/* Layer 2 - Pastel Purple */}
          <path
            d="M0,30 C200,110 450,10 650,70 C850,130 1050,30 1200,60 L1200,120 L0,120 Z"
            fill="#e9d5ff"
            opacity="0.75"
          />
          {/* Layer 3 - Vibrant Purple */}
          <path
            d="M0,50 C300,120 600,30 850,90 C1050,130 1150,70 1200,80 L1200,120 L0,120 Z"
            fill="#c084fc"
            opacity="0.65"
          />
          {/* Layer 4 - Rich Violet */}
          <path
            d="M0,75 C250,130 550,60 800,110 C1000,140 1120,90 1200,95 L1200,120 L0,120 Z"
            fill="#9333ea"
            opacity="0.5"
          />
        </svg>
      </div>

      {/* Main Glass Card */}
      <div className="w-full max-w-[1040px] bg-white rounded-[28px] shadow-[0_20px_60px_-15px_rgba(124,58,237,0.12)] border border-purple-50 overflow-hidden relative z-10 flex flex-col lg:flex-row items-stretch my-auto">
        {/* Left Column: 3D Laptop Illustration */}
        <div className="w-full lg:w-[48%] bg-gradient-to-b from-[#faf5ff] via-[#f3e8ff]/60 to-[#edf5ff] p-6 sm:p-10 flex flex-col items-center justify-center relative overflow-hidden min-h-[300px] lg:min-h-[520px]">
          {/* Soft backdrop radial glow */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(243,232,255,0.9)_0%,_transparent_70%)] pointer-events-none" />

          {/* Floating </> Badge near Laptop */}
          <div className="absolute top-10 left-8 sm:top-14 sm:left-10 z-20 animate-pulse">
            <div className="w-14 h-14 rounded-2xl bg-white shadow-[0_12px_30px_rgba(124,58,237,0.18)] border border-purple-100 flex items-center justify-center text-purple-600 font-mono font-extrabold text-2xl -rotate-12">
              {"</>"}
            </div>
          </div>

          {/* Laptop 3D Image */}
          <div className="relative z-10 w-full max-w-[380px] transform hover:scale-[1.02] transition-transform duration-500 ease-out flex justify-center items-center">
            <img
              src="/laptop_purple_illustration.jpg"
              alt="Code Editor Laptop"
              className="w-full h-auto object-contain drop-shadow-[0_20px_35px_rgba(124,58,237,0.22)]"
            />
          </div>
        </div>

        {/* Right Column: Form Container */}
        <div className="w-full lg:w-[52%] p-6 sm:p-10 md:p-12 flex flex-col justify-center bg-white">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
