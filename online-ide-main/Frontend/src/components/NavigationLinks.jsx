import { useEffect, lazy, Suspense, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { LOCAL_STORAGE_TOKEN_KEY, LOCAL_STORAGE_USERNAME_KEY } from "../utils/constants";
import { 
  SiHtml5, SiPython, SiJavascript, SiC, SiCplusplus, SiRust, 
  SiGo, SiMongodb, SiSwift, SiRuby, SiTypescript, SiDart, 
  SiKotlin, SiScala, SiJulia
} from "react-icons/si";
import { FaJava } from "react-icons/fa";
import { FaCss3Alt } from "react-icons/fa6";
import { BsGlobe, BsRocketTakeoff, BsShieldLock } from "react-icons/bs";
import { TbSql } from "react-icons/tb";
import { VscTerminalCmd } from "react-icons/vsc";
import { FiSearch, FiArrowRight } from "react-icons/fi";
import { BsLightningChargeFill } from "react-icons/bs";

const navLinks = [
  { to: "/html", text: "HTML", icon: <SiHtml5 className="text-xl text-orange-500" /> },
  { to: "/css", text: "CSS", icon: <FaCss3Alt className="text-xl text-blue-500" /> },
  { to: "/python", text: "Python", icon: <SiPython className="text-xl text-green-400" /> },
  { to: "/javascript", text: "Javascript", icon: <SiJavascript className="text-xl text-yellow-400" /> },
  { to: "/c", text: "C", icon: <SiC className="text-xl text-blue-400" /> },
  { to: "/cpp", text: "C++", icon: <SiCplusplus className="text-xl text-blue-500" /> },
  { to: "/java", text: "Java", icon: <FaJava className="text-xl text-orange-600" /> },
  { to: "/csharp", text: "C#", icon: <span className="text-xl font-bold text-purple-500">C#</span> },
  { to: "/rust", text: "Rust", icon: <SiRust className="text-xl text-orange-400" /> },
  { to: "/go", text: "Go", icon: <SiGo className="text-xl text-cyan-400" /> },

  { to: "/sql", text: "SQL", icon: <TbSql className="text-xl text-indigo-400" /> },

  { to: "/swift", text: "Swift", icon: <SiSwift className="text-xl text-orange-500" /> },
  { to: "/ruby", text: "Ruby", icon: <SiRuby className="text-xl text-red-500" /> },
  { to: "/typescript", text: "Typescript", icon: <SiTypescript className="text-xl text-blue-500" /> },
  { to: "/dart", text: "Dart", icon: <SiDart className="text-xl text-cyan-500" /> },
  { to: "/kotlin", text: "Kotlin", icon: <SiKotlin className="text-xl text-purple-500" /> },
  { to: "/perl", text: "Perl", icon: <VscTerminalCmd className="text-xl text-blue-300" /> },
  { to: "/scala", text: "Scala", icon: <SiScala className="text-xl text-red-600" /> },
  { to: "/julia", text: "Julia", icon: <SiJulia className="text-xl text-purple-400" /> },
];

const SharedLinks = lazy(() => import("./SharedLinks"));

const NavCard = ({ to, text, icon, baseUrl }) => {
  const [isHovered, setIsHovered] = useState(false);
  const isJS = text === "Javascript";

  return (
    <Link
      to={`${baseUrl}${to}`}
      onClick={() => {
        const lang = to.replace("/", "");
        sessionStorage.removeItem(`__${lang}ProjectId__`);
        sessionStorage.removeItem(`__${lang}ProjectTitle__`);
      }}
      aria-label={`Navigate to ${text} Editor`}
      title={text}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`relative w-full px-5 py-4 flex items-center justify-between bg-white dark:bg-[#1a1f33] rounded-2xl transition-all duration-300 shadow-sm ${
        isJS || isHovered 
          ? "border-2 border-purple-500 dark:border-purple-500/80 shadow-[0_0_15px_rgba(168,85,247,0.4)]" 
          : "border border-gray-100 dark:border-white/5 hover:border-gray-300 dark:hover:border-white/20"
      }`}
      style={{
        transform: isHovered ? "translateY(-2px)" : "translateY(0)"
      }}
    >
      <div className="flex items-center space-x-3">
        <div className={`p-2 rounded-lg ${isJS || isHovered ? 'bg-purple-50 dark:bg-purple-500/10' : 'bg-gray-50 dark:bg-white/5'}`}>
          {icon}
        </div>
        <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{text}</span>
      </div>
      <FiArrowRight className={`text-lg transition-transform duration-300 ${isHovered ? 'translate-x-1 text-purple-500' : 'text-gray-400 dark:text-gray-500'}`} />
    </Link>
  );
};

const NavigationLinks = () => {
  const baseUrl = window.location.origin;
  const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
  const username = localStorage.getItem(LOCAL_STORAGE_USERNAME_KEY) || "Guest";
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    document.title = "Online IDE - Glad432";
  }, []);

  const filteredLinks = useMemo(() => {
    if (!searchQuery) return navLinks;
    return navLinks.filter(link => link.text.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery]);

  return (
    <div className="flex-grow flex flex-col p-6 max-w-[1400px] mx-auto w-full relative z-10">
      
      {/* Background Gradients */}
      <div className="fixed top-0 left-1/4 w-[500px] h-[500px] bg-purple-400/20 dark:bg-purple-500/10 rounded-full blur-[120px] -z-10 pointer-events-none"></div>
      <div className="fixed bottom-0 right-1/4 w-[400px] h-[400px] bg-blue-400/20 dark:bg-blue-500/10 rounded-full blur-[100px] -z-10 pointer-events-none"></div>

      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4 mt-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white mb-2 flex items-center">
            Welcome back, {username}! <span className="ml-2 waving-hand">👋</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm md:text-base">
            Code, Compile, Run and Share your ideas in 20+ languages.
          </p>
        </div>
        
        <div className="relative w-full md:w-72">
          <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg" />
          <input 
            type="text" 
            placeholder="Search languages..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white dark:bg-[#1a1f33] border border-gray-200 dark:border-white/10 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-800 dark:text-white shadow-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 mb-10">
        {filteredLinks.map((link) => (
          <NavCard key={link.to} {...link} baseUrl={baseUrl} />
        ))}
        {filteredLinks.length === 0 && (
          <div className="col-span-full py-10 text-center text-gray-500 dark:text-gray-400">
            No languages found matching "{searchQuery}"
          </div>
        )}
      </div>

      {/* Bottom Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-auto">
        <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md p-5 rounded-2xl border border-gray-200 dark:border-white/5 flex items-center space-x-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-500/20 flex items-center justify-center text-blue-500">
            <BsRocketTakeoff className="text-2xl" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white text-sm">20+ Languages</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Code in your favorite language</p>
          </div>
        </div>

        <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md p-5 rounded-2xl border border-gray-200 dark:border-white/5 flex items-center space-x-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-yellow-100 dark:bg-yellow-500/20 flex items-center justify-center text-yellow-500">
            <BsLightningChargeFill className="text-2xl" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white text-sm">Instant Execution</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Run your code in real-time</p>
          </div>
        </div>

        <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md p-5 rounded-2xl border border-gray-200 dark:border-white/5 flex items-center space-x-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-green-100 dark:bg-green-500/20 flex items-center justify-center text-green-500">
            <BsShieldLock className="text-2xl" />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white text-sm">Secure & Private</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">Your code is safe with us</p>
          </div>
        </div>
      </div>

      {token && (
        <Suspense fallback={<div className="text-center p-4 mt-8 text-gray-500">Loading shared links...</div>}>
          <div className="mt-12">
            <SharedLinks />
          </div>
        </Suspense>
      )}
    </div>
  );
};

export default NavigationLinks;
