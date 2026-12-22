import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { IoLogoPython, IoHardwareChipOutline } from "react-icons/io5";
import {
  SiJavascript,
  SiRust,
  SiMongodb,
  SiSwift,
  SiRuby,
  SiDart,
  SiPerl,
  SiScala,
  SiHtml5,
  SiJulia,
  SiGnubash,
  SiElixir,
  SiErlang,
  SiFsharp,
  SiApachegroovy,
  SiHaskell,
  SiLua,
  SiMysql,
  SiApple,
  SiPhp,
  SiPostgresql,
  SiR,
  SiDotnet
} from "react-icons/si";
import { VscTerminalCmd, VscTerminalPowershell } from "react-icons/vsc";
import { FaGolang, FaCss3Alt } from "react-icons/fa6";
import { RiJavaFill } from "react-icons/ri";
import {
  PiFileCppFill,
  PiFileCSharpFill,
  PiFileCFill,
  PiFileSqlFill,
} from "react-icons/pi";
import { TbBrandKotlin } from "react-icons/tb";
import { BiLogoTypescript } from "react-icons/bi";
import { LOCAL_STORAGE_TOKEN_KEY, GENAI_API_URL, BACKEND_API_URL } from "../utils/constants";

const Register = lazy(() => import("../pages/Register"));
const Login = lazy(() => import("../pages/Login"));
const ForgotPassword = lazy(() => import("../pages/ForgotPassword"));
const Accounts = lazy(() => import("../pages/Accounts"));
const NotFound = lazy(() => import("../pages/NotFound"));
const NavigationLinks = lazy(() => import("../components/NavigationLinks"));
const CodeEditor = lazy(() => import("../components/CodeEditor"));
const WorkspaceEditor = lazy(() => import("../components/WorkspaceEditor"));
const ShareEditor = lazy(() => import("../components/ShareEditor"));
const PlaceholderPage = lazy(() => import("../pages/PlaceholderPage"));
const Settings = lazy(() => import("../pages/Settings"));
const HelpSupport = lazy(() => import("../pages/HelpSupport"));
const MyCodes = lazy(() => import("../pages/MyCodes"));
const Files = lazy(() => import("../pages/Files"));

const isAuthenticated = () => !!localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);

const ProtectedRoute = ({ element }) => {
  return isAuthenticated() ? element : <Navigate to="/login" />;
};

const RedirectedRoute = ({ element }) => {
  return !isAuthenticated() ? element : <Navigate to="/" />;
};

const PageLoader = () => (
  <div className="flex justify-center items-center min-h-[60vh]">
    <div className="flex items-center space-x-2">
      <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      <span className="text-gray-600 dark:text-gray-300">Loading...</span>
    </div>
  </div>
);

const LazyRoute = ({ element }) => (
  <Suspense fallback={<PageLoader />}>{element}</Suspense>
);

const languages = [
  {
    path: "/html",
    language: "html",
    icon: SiHtml5,
    getSample: () =>
      import("../samples/html.html?raw").then((module) => module.default),
  },
  {
    path: "/css",
    language: "css",
    icon: FaCss3Alt,
    getSample: () =>
      import("../samples/css.css?raw").then((module) => module.default),
  },
  {
    path: "/python",
    language: "python",
    icon: IoLogoPython,
    getSample: () =>
      import("../samples/python.py?raw").then((module) => module.default),
  },
  {
    path: "/javascript",
    language: "javascript",
    icon: SiJavascript,
    getSample: () =>
      import("../samples/javascript.js?raw").then((module) => module.default),
  },
  {
    path: "/c",
    language: "c",
    icon: PiFileCFill,
    getSample: () =>
      import("../samples/c.c?raw").then((module) => module.default),
  },
  {
    path: "/cpp",
    language: "cpp",
    icon: PiFileCppFill,
    getSample: () =>
      import("../samples/cpp.cpp?raw").then((module) => module.default),
  },
  {
    path: "/java",
    language: "java",
    icon: RiJavaFill,
    getSample: () =>
      import("../samples/java.java?raw").then((module) => module.default),
  },
  {
    path: "/csharp",
    language: "csharp",
    icon: PiFileCSharpFill,
    getSample: () =>
      import("../samples/csharp.cs?raw").then((module) => module.default),
  },
  {
    path: "/rust",
    language: "rust",
    icon: SiRust,
    getSample: () =>
      import("../samples/rust.rs?raw").then((module) => module.default),
  },
  {
    path: "/go",
    language: "go",
    icon: FaGolang,
    getSample: () =>
      import("../samples/go.go?raw").then((module) => module.default),
  },
  {
    path: "/sql",
    language: "sql",
    icon: PiFileSqlFill,
    getSample: () =>
      import("../samples/sql.sql?raw").then((module) => module.default),
  },
  {
    path: "/swift",
    language: "swift",
    icon: SiSwift,
    getSample: () =>
      import("../samples/swift.swift?raw").then((module) => module.default),
  },
  {
    path: "/ruby",
    language: "ruby",
    icon: SiRuby,
    getSample: () =>
      import("../samples/ruby.rb?raw").then((module) => module.default),
  },
  {
    path: "/typescript",
    language: "typescript",
    icon: BiLogoTypescript,
    getSample: () =>
      import("../samples/typescript.ts?raw").then((module) => module.default),
  },
  {
    path: "/dart",
    language: "dart",
    icon: SiDart,
    getSample: () =>
      import("../samples/dart.dart?raw").then((module) => module.default),
  },
  {
    path: "/kotlin",
    language: "kotlin",
    icon: TbBrandKotlin,
    getSample: () =>
      import("../samples/kotlin.kt?raw").then((module) => module.default),
  },
  {
    path: "/perl",
    language: "perl",
    icon: SiPerl,
    getSample: () =>
      import("../samples/perl.pl?raw").then((module) => module.default),
  },
  {
    path: "/scala",
    language: "scala",
    icon: SiScala,
    getSample: () =>
      import("../samples/scala.scala?raw").then((module) => module.default),
  },
  {
    path: "/julia",
    language: "julia",
    icon: SiJulia,
    getSample: () =>
      import("../samples/julia.jl?raw").then((module) => module.default),
  },
  { path: "/assembly", language: "assembly", icon: VscTerminalCmd, getSample: () => import("../samples/assembly.asm?raw").then(m => m.default) },
  { path: "/bash", language: "bash", icon: SiGnubash, getSample: () => import("../samples/bash.sh?raw").then(m => m.default) },
  { path: "/cobol", language: "cobol", icon: VscTerminalCmd, getSample: () => import("../samples/cobol.cbl?raw").then(m => m.default) },
  { path: "/elixir", language: "elixir", icon: SiElixir, getSample: () => import("../samples/elixir.exs?raw").then(m => m.default) },
  { path: "/erlang", language: "erlang", icon: SiErlang, getSample: () => import("../samples/erlang.erl?raw").then(m => m.default) },
  { path: "/fsharp", language: "fsharp", icon: SiFsharp, getSample: () => import("../samples/fsharp.fs?raw").then(m => m.default) },
  { path: "/fortran", language: "fortran", icon: VscTerminalCmd, getSample: () => import("../samples/fortran.f90?raw").then(m => m.default) },
  { path: "/groovy", language: "groovy", icon: SiApachegroovy, getSample: () => import("../samples/groovy.groovy?raw").then(m => m.default) },
  { path: "/haskell", language: "haskell", icon: SiHaskell, getSample: () => import("../samples/haskell.hs?raw").then(m => m.default) },
  { path: "/lisp", language: "lisp", icon: VscTerminalCmd, getSample: () => import("../samples/lisp.lisp?raw").then(m => m.default) },
  { path: "/lua", language: "lua", icon: SiLua, getSample: () => import("../samples/lua.lua?raw").then(m => m.default) },
  { path: "/matlab", language: "matlab", icon: VscTerminalCmd, getSample: () => import("../samples/matlab.m?raw").then(m => m.default) },
  { path: "/mql", language: "mql", icon: SiMongodb, getSample: () => import("../samples/mql.js?raw").then(m => m.default) },
  { path: "/mysql", language: "mysql", icon: SiMysql, getSample: () => import("../samples/mysql.sql?raw").then(m => m.default) },
  { path: "/objective-c", language: "objective-c", icon: SiApple, getSample: () => import("../samples/objective-c.m?raw").then(m => m.default) },
  { path: "/php", language: "php", icon: SiPhp, getSample: () => import("../samples/php.php?raw").then(m => m.default) },
  { path: "/postgresql", language: "postgresql", icon: SiPostgresql, getSample: () => import("../samples/postgresql.sql?raw").then(m => m.default) },
  { path: "/prolog", language: "prolog", icon: VscTerminalCmd, getSample: () => import("../samples/prolog.pl?raw").then(m => m.default) },
  { path: "/powershell", language: "powershell", icon: VscTerminalPowershell, getSample: () => import("../samples/powershell.ps1?raw").then(m => m.default) },
  { path: "/r", language: "r", icon: SiR, getSample: () => import("../samples/r.R?raw").then(m => m.default) },
  { path: "/vbnet", language: "vbnet", icon: SiDotnet, getSample: () => import("../samples/vbnet.vb?raw").then(m => m.default) },
  { path: "/verilog", language: "verilog", icon: IoHardwareChipOutline, getSample: () => import("../samples/verilog.v?raw").then(m => m.default) },
  { path: "/vhdl", language: "vhdl", icon: IoHardwareChipOutline, getSample: () => import("../samples/vhdl.vhd?raw").then(m => m.default) },
];

const EditorRoutes = ({ isDarkMode }) => (
  <div className="flex-grow">
    <Routes>
      <Route
        path="/register"
        element={
          <LazyRoute
            element={<RedirectedRoute element={<Register isDarkMode />} />}
          />
        }
      />
      <Route
        path="/login"
        element={
          <LazyRoute element={<RedirectedRoute element={<Login />} />} />
        }
      />
      <Route
        path="/forgot-password"
        element={<LazyRoute element={<ForgotPassword />} />}
      />
      <Route
        path="/account/:username"
        element={
          <LazyRoute element={<ProtectedRoute element={<Accounts />} />} />
        }
      />
      <Route path="/" element={<LazyRoute element={<NavigationLinks />} />} />
      <Route path="/my-codes" element={<LazyRoute element={<MyCodes />} />} />
      <Route path="/files" element={<LazyRoute element={<Files />} />} />
      <Route path="/settings" element={<Navigate to="/settings/account" replace />} />
      <Route path="/settings/:category" element={<LazyRoute element={<ProtectedRoute element={<Settings />} />} />} />
      <Route path="/help" element={<LazyRoute element={<ProtectedRoute element={<HelpSupport />} />} />} />
      <Route
        path="/share/:shareId"
        element={
          <LazyRoute element={<ShareEditor isDarkMode={isDarkMode} />} />
        }
      />
      <Route
        path="/share/:language/:shareId"
        element={
          <LazyRoute element={<ShareEditor isDarkMode={isDarkMode} />} />
        }
      />
      <Route
        path="/:shareId"
        element={
          <LazyRoute element={<ShareEditor isDarkMode={isDarkMode} />} />
        }
      />
      <Route
        path="/:language/:shareId"
        element={
          <LazyRoute element={<ShareEditor isDarkMode={isDarkMode} />} />
        }
      />
      <Route
        path="/project/:id"
        element={
          <LazyRoute element={<ProtectedRoute element={<WorkspaceEditor isDarkMode={isDarkMode} />} />} />
        }
      />
      {languages.map(({ path, language, icon, getSample }) => (
        <Route
          key={path}
          path={path}
          element={
            <LazyRoute
              element={
                <CodeEditor
                  language={language}
                  reactIcon={icon}
                  apiEndpoint={`${BACKEND_API_URL}/api/execute`}
                  isDarkMode={isDarkMode}
                  defaultCode={getSample}
                />
              }
            />
          }
        />
      ))}
      <Route path="*" element={<LazyRoute element={<NotFound />} />} />
    </Routes>
  </div>
);

export default EditorRoutes;
