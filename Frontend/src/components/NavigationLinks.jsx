import { useEffect, lazy, Suspense, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { LOCAL_STORAGE_TOKEN_KEY, LOCAL_STORAGE_USERNAME_KEY } from "../utils/constants";
import { 
  SiHtml5, SiPython, SiJavascript, SiC, SiCplusplus, SiRust, 
  SiGo, SiMongodb, SiSwift, SiRuby, SiTypescript, SiDart, 
  SiKotlin, SiScala, SiJulia, SiGnubash, SiElixir, SiErlang, 
  SiFsharp, SiApachegroovy, SiHaskell, SiLua, SiMysql,
  SiApple, SiPhp, SiPostgresql, SiR, SiDotnet
} from "react-icons/si";
import { FaJava, FaEllipsisH } from "react-icons/fa";
import { FaCss3Alt } from "react-icons/fa6";
import { BsGlobe, BsRocketTakeoff, BsShieldLock } from "react-icons/bs";
import { TbSql } from "react-icons/tb";
import { VscTerminalCmd, VscTerminalPowershell } from "react-icons/vsc";
import { FiSearch, FiArrowRight } from "react-icons/fi";
import { BsLightningChargeFill } from "react-icons/bs";
import { IoHardwareChipOutline } from "react-icons/io5";

const navLinks = [
  { to: "/assembly", text: "Assembly (x86)", subtitle: "Low-level Programming", icon: <VscTerminalCmd className="text-xl text-gray-500" /> },
  { to: "/bash", text: "Bash (Shell Script)", subtitle: "Command Line Scripting", icon: <SiGnubash className="text-xl text-green-500" /> },
  { to: "/c", text: "C", subtitle: "System Programming", icon: <SiC className="text-xl text-blue-400" /> },
  { to: "/cpp", text: "C++", subtitle: "Object-Oriented Programming", icon: <SiCplusplus className="text-xl text-blue-500" /> },
  { to: "/csharp", text: "C#", subtitle: "Modern OOP Language", icon: <span className="text-xl font-bold text-purple-500">C#</span> },
  { to: "/cobol", text: "COBOL", subtitle: "Enterprise Programming", icon: <span className="text-xl font-bold text-blue-400">COBOL</span> },
  { to: "/css", text: "CSS", subtitle: "Cascading Style Sheets", icon: <FaCss3Alt className="text-xl text-blue-500" /> },
  { to: "/dart", text: "Dart", subtitle: "Client-optimized Language", icon: <SiDart className="text-xl text-cyan-500" /> },
  { to: "/elixir", text: "Elixir", subtitle: "Functional Language", icon: <SiElixir className="text-xl text-purple-600" /> },
  { to: "/erlang", text: "Erlang", subtitle: "Concurrent Programming", icon: <SiErlang className="text-xl text-red-500" /> },
  { to: "/fsharp", text: "F#", subtitle: "Functional Programming", icon: <SiFsharp className="text-xl text-blue-400" /> },
  { to: "/fortran", text: "Fortran", subtitle: "Scientific Programming", icon: <span className="text-xl font-bold text-purple-600">F</span> },
  { to: "/go", text: "Go (Golang)", subtitle: "Concurrent Programming", icon: <SiGo className="text-xl text-cyan-400" /> },
  { to: "/groovy", text: "Groovy", subtitle: "JVM Scripting Language", icon: <SiApachegroovy className="text-xl text-teal-500" /> },
  { to: "/haskell", text: "Haskell", subtitle: "Functional Programming", icon: <SiHaskell className="text-xl text-purple-500" /> },
  { to: "/html", text: "HTML", subtitle: "HyperText Markup Language", icon: <SiHtml5 className="text-xl text-orange-500" /> },
  { to: "/java", text: "Java", subtitle: "Platform Based Programming", icon: <FaJava className="text-xl text-orange-600" /> },
  { to: "/javascript", text: "JavaScript", subtitle: "Dynamic Programming", icon: <SiJavascript className="text-xl text-yellow-400" /> },
  { to: "/julia", text: "Julia", subtitle: "High-Performance Language", icon: <SiJulia className="text-xl text-purple-400" /> },
  { to: "/kotlin", text: "Kotlin", subtitle: "Modern JVM Language", icon: <SiKotlin className="text-xl text-purple-500" /> },
  { to: "/lisp", text: "Lisp", subtitle: "Functional Programming", icon: <span className="text-xl font-bold text-red-600">()</span> },
  { to: "/lua", text: "Lua", subtitle: "Scripting Language", icon: <SiLua className="text-xl text-blue-600" /> },
  { to: "/matlab", text: "MATLAB", subtitle: "Numerical Computing", icon: <span className="text-xl font-bold text-orange-500">M</span> },
  { to: "/mql", text: "MongoDB Query Language (MQL)", subtitle: "NoSQL Database Query Language", icon: <SiMongodb className="text-xl text-green-500" /> },
  { to: "/mysql", text: "MySQL (SQL)", subtitle: "Relational Database Language", icon: <SiMysql className="text-xl text-blue-400" /> },
  { to: "/objective-c", text: "Objective-C", subtitle: "Apple Platform Development", icon: <SiApple className="text-xl text-black dark:text-white" /> },
  { to: "/perl", text: "Perl", subtitle: "Practical Extraction and Report", icon: <span className="text-xl font-bold text-blue-500">🐪</span> },
  { to: "/php", text: "PHP", subtitle: "Server-side Scripting", icon: <SiPhp className="text-xl text-indigo-500" /> },
  { to: "/postgresql", text: "PostgreSQL (SQL)", subtitle: "Relational Database Language", icon: <SiPostgresql className="text-xl text-blue-400" /> },
  { to: "/prolog", text: "Prolog", subtitle: "Logic Programming", icon: <span className="text-xl font-bold text-green-600">🦉</span> },
  { to: "/powershell", text: "PowerShell", subtitle: "Automation Scripting", icon: <VscTerminalPowershell className="text-xl text-blue-500" /> },
  { to: "/python", text: "Python", subtitle: "High-level Programming", icon: <SiPython className="text-xl text-blue-400" /> },
  { to: "/r", text: "R", subtitle: "Statistical Computing", icon: <SiR className="text-xl text-blue-500" /> },
  { to: "/ruby", text: "Ruby", subtitle: "Productive Scripting", icon: <SiRuby className="text-xl text-red-500" /> },
  { to: "/rust", text: "Rust", subtitle: "Systems Programming", icon: <SiRust className="text-xl text-orange-400" /> },
  { to: "/scala", text: "Scala", subtitle: "Scalable Language", icon: <SiScala className="text-xl text-red-600" /> },
  { to: "/bash", text: "Shell (Bash)", subtitle: "Command Line Scripting", icon: <SiGnubash className="text-xl text-green-500" /> },
  { to: "/sql", text: "SQL", subtitle: "Structured Query Language", icon: <TbSql className="text-xl text-indigo-400" /> },
  { to: "/swift", text: "Swift", subtitle: "iOS App Development", icon: <SiSwift className="text-xl text-orange-500" /> },
  { to: "/typescript", text: "TypeScript", subtitle: "Typed JavaScript at Scale", icon: <span className="text-xl font-bold text-blue-500">TS</span> },
  { to: "/vbnet", text: "VB.NET", subtitle: ".NET Framework Language", icon: <SiDotnet className="text-xl text-purple-600" /> },
  { to: "/verilog", text: "Verilog", subtitle: "Hardware Description", icon: <span className="text-xl font-bold text-green-500">V</span> },
  { to: "/vhdl", text: "VHDL", subtitle: "Hardware Description", icon: <span className="text-xl font-bold text-purple-500">VHDL</span> }
];

const SharedLinks = lazy(() => import("./SharedLinks"));

const NavCard = ({ to, text, subtitle, icon, baseUrl }) => {
  const [isHovered, setIsHovered] = useState(false);
  const isSpecial = text === "More Coming Soon...";

  if (isSpecial) {
    return (
      <div
        className="relative w-full px-5 py-4 flex items-center justify-between bg-white dark:bg-[#1a1f33] rounded-2xl border border-gray-100 dark:border-white/5 opacity-70"
      >
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-lg bg-gray-50 dark:bg-white/5 text-gray-400">
            {icon}
          </div>
          <div>
            <span className="block text-sm font-semibold text-gray-800 dark:text-gray-200">{text}</span>
          </div>
        </div>
      </div>
    );
  }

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
        isHovered 
          ? "border-2 border-purple-500 dark:border-purple-500/80 shadow-[0_0_15px_rgba(168,85,247,0.4)]" 
          : "border border-gray-100 dark:border-white/5 hover:border-gray-300 dark:hover:border-white/20"
      }`}
      style={{
        transform: isHovered ? "translateY(-2px)" : "translateY(0)"
      }}
    >
      <div className="flex items-center space-x-3">
        <div className={`p-2 rounded-lg ${isHovered ? 'bg-purple-50 dark:bg-purple-500/10' : 'bg-gray-50 dark:bg-white/5'}`}>
          {icon}
        </div>
        <div>
          <span className="block text-sm font-semibold text-gray-800 dark:text-gray-200">{text}</span>
          {subtitle && <span className="block text-[11px] text-gray-500 mt-0.5">{subtitle}</span>}
        </div>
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
            Code, Compile, Run and Share your ideas in 30+ languages.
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

      {/* Special Web Development Card */}
      {!searchQuery && (
        <div className="mb-6 w-full max-w-md">
          <Link
            to={`${baseUrl}/html`}
            className="group relative w-full px-6 py-5 flex items-center justify-between bg-white dark:bg-[#1a1f33] rounded-2xl transition-all duration-300 shadow-sm border border-purple-200 dark:border-purple-500/30 hover:border-purple-500 dark:hover:border-purple-500/80 hover:shadow-[0_0_15px_rgba(168,85,247,0.4)]"
          >
            <div className="flex items-center space-x-6">
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 bg-orange-100 rounded flex items-center justify-center">
                    <SiHtml5 className="text-3xl text-orange-500" />
                  </div>
                  <span className="text-xs mt-1 font-bold">HTML</span>
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 bg-blue-100 rounded flex items-center justify-center">
                    <FaCss3Alt className="text-3xl text-blue-500" />
                  </div>
                  <span className="text-xs mt-1 font-bold">CSS</span>
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-12 h-12 bg-yellow-100 rounded flex items-center justify-center">
                    <SiJavascript className="text-3xl text-yellow-500" />
                  </div>
                  <span className="text-xs mt-1 font-bold">JavaScript</span>
                </div>
              </div>
              <div className="ml-4">
                <span className="block text-base font-bold text-gray-900 dark:text-white">HTML / CSS / JS</span>
                <span className="block text-sm text-gray-500 mt-1">Web Development</span>
              </div>
            </div>
            <FiArrowRight className="text-xl text-gray-400 group-hover:text-purple-500 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 mb-10">
        {filteredLinks.map((link) => (
          <NavCard key={link.text} {...link} baseUrl={baseUrl} />
        ))}
        {!searchQuery && (
          <NavCard to="#" text="More Coming Soon..." icon={<FaEllipsisH />} baseUrl={baseUrl} />
        )}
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
            <h3 className="font-bold text-gray-900 dark:text-white text-sm">30+ Languages</h3>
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
