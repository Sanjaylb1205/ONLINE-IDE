import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import MonacoEditor from "@monaco-editor/react";
import {
  BACKEND_API_URL,
  getPublicShareUrl,
  generateShareMessage,
} from "../utils/constants";
import {
  getLanguageConfig,
  getMonacoLanguageId,
  normalizeLanguageId,
} from "../utils/languages";
import { copyTextToClipboard } from "../utils/shareModal";
import { FaSpinner, FaGolang, FaCss3Alt, FaDownload, FaCopy, FaWhatsapp } from "react-icons/fa6";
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
  SiJulia,
  SiHtml5,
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
  SiDotnet,
} from "react-icons/si";
import { VscTerminalCmd, VscTerminalPowershell } from "react-icons/vsc";
import { RiJavaFill } from "react-icons/ri";
import {
  PiFileCppFill,
  PiFileCSharpFill,
  PiFileCFill,
  PiFileSqlFill,
} from "react-icons/pi";
import { TbBrandKotlin } from "react-icons/tb";
import { BiLogoTypescript } from "react-icons/bi";
import { FiClipboard, FiExternalLink, FiFile, FiCalendar, FiCode } from "react-icons/fi";
import { MdDone } from "react-icons/md";

const languageIcons = {
  html: SiHtml5,
  css: FaCss3Alt,
  python: IoLogoPython,
  javascript: SiJavascript,
  typescript: BiLogoTypescript,
  c: PiFileCFill,
  cpp: PiFileCppFill,
  java: RiJavaFill,
  csharp: PiFileCSharpFill,
  rust: SiRust,
  go: FaGolang,
  sql: PiFileSqlFill,
  swift: SiSwift,
  ruby: SiRuby,
  dart: SiDart,
  kotlin: TbBrandKotlin,
  perl: SiPerl,
  scala: SiScala,
  julia: SiJulia,
  assembly: VscTerminalCmd,
  bash: SiGnubash,
  shell: SiGnubash,
  cobol: VscTerminalCmd,
  elixir: SiElixir,
  erlang: SiErlang,
  fsharp: SiFsharp,
  fortran: VscTerminalCmd,
  groovy: SiApachegroovy,
  haskell: SiHaskell,
  lisp: VscTerminalCmd,
  lua: SiLua,
  matlab: VscTerminalCmd,
  mql: SiMongodb,
  mongodb: SiMongodb,
  mysql: SiMysql,
  "objective-c": SiApple,
  php: SiPhp,
  postgresql: SiPostgresql,
  prolog: VscTerminalCmd,
  powershell: VscTerminalPowershell,
  r: SiR,
  vbnet: SiDotnet,
  verilog: IoHardwareChipOutline,
  vhdl: IoHardwareChipOutline,
};

const SHARE_ID_RE = /^[a-zA-Z0-9._-]{4,128}$/;

const ShareEditor = ({ isDarkMode }) => {
  const params = useParams();
  const navigate = useNavigate();
  const rawShareId =
    params.language && params.shareId
      ? `${params.language}-${params.shareId}`
      : params.shareId || "";
  const shareId = rawShareId.trim();

  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [state, setState] = useState({
    code: "",
    language: "",
    languageName: "",
    filename: "",
    title: "",
    createdAt: null,
    notFound: false,
    errorMessage: "",
    loading: true,
  });

  const copyCodeTimer = useRef(null);
  const copyLinkTimer = useRef(null);

  const { code, language, languageName, filename, title, createdAt, notFound, errorMessage, loading } = state;

  const langConfig = getLanguageConfig(language);
  const IconComponent = languageIcons[language] || FiCode;
  const displayLangName = languageName || langConfig.name || language;
  const displayFilename = filename || langConfig.defaultFileName || `main${langConfig.extension || ".txt"}`;
  const monacoLanguage = getMonacoLanguageId(language);
  const shareUrl = getPublicShareUrl(shareId);
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    generateShareMessage(shareUrl, displayLangName)
  )}`;
  const formattedCreatedAt = createdAt
    ? new Date(createdAt).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "";

  const fetchSharedCode = useCallback(async () => {
    if (!shareId || !SHARE_ID_RE.test(shareId)) {
      setState((prev) => ({
        ...prev,
        loading: false,
        notFound: true,
        errorMessage: "The share link format is invalid.",
      }));
      return;
    }

    setState((prev) => ({ ...prev, loading: true, notFound: false, errorMessage: "" }));

    try {
      const response = await fetch(`${BACKEND_API_URL}/api/share/${encodeURIComponent(shareId)}`, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });

      let data = null;
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }

      if (response.ok && data && typeof data.code === "string") {
        const normLang = normalizeLanguageId(data.language);
        const cfg = getLanguageConfig(normLang);
        setState({
          code: data.code,
          language: normLang,
          languageName: data.languageName || cfg.name,
          filename: data.filename || cfg.defaultFileName,
          title: data.title || `${cfg.name} - ${cfg.defaultFileName}`,
          createdAt: data.createdAt || null,
          notFound: false,
          errorMessage: "",
          loading: false,
        });
      } else {
        setState({
          code: "",
          language: "",
          languageName: "",
          filename: "",
          title: "",
          createdAt: null,
          notFound: true,
          errorMessage: data?.error || "This shared code link does not exist or has been deleted.",
          loading: false,
        });
      }
    } catch (_) {
      setState({
        code: "",
        language: "",
        languageName: "",
        filename: "",
        title: "",
        createdAt: null,
        notFound: true,
        errorMessage: "Unable to reach the server to load this shared code. Please check your connection and try again.",
        loading: false,
      });
    }
  }, [shareId]);

  useEffect(() => {
    fetchSharedCode();
    return () => {
      if (copyCodeTimer.current) clearTimeout(copyCodeTimer.current);
      if (copyLinkTimer.current) clearTimeout(copyLinkTimer.current);
    };
  }, [fetchSharedCode]);

  const handleCopyCode = async () => {
    const ok = await copyTextToClipboard(code);
    if (!ok) return;
    if (copyCodeTimer.current) clearTimeout(copyCodeTimer.current);
    setCopiedCode(true);
    copyCodeTimer.current = setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(shareUrl);
    if (!ok) return;
    if (copyLinkTimer.current) clearTimeout(copyLinkTimer.current);
    setCopiedLink(true);
    copyLinkTimer.current = setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleDownload = () => {
    if (!code) return;
    const ext = langConfig.extension || ".txt";
    const safeName = displayFilename.includes(".") ? displayFilename : `${displayFilename}${ext}`;
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleOpenInEditor = () => {
    const routePath = langConfig.routePath || `/${language}`;
    try {
      sessionStorage.setItem(`__${language}Code__`, code);
      sessionStorage.setItem(`__${language}ProjectTitle__`, title || displayFilename);
    } catch (_) {}
    navigate(routePath);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[75vh] px-4 bg-gray-50 dark:bg-[#000c18]">
        <div className="flex flex-col items-center gap-4 p-8 rounded-2xl bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 shadow-sm max-w-sm w-full text-center">
          <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <FaSpinner className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Loading Shared Code
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Fetching code from ONLINE IDE...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex items-center justify-center min-h-[75vh] px-4 bg-gray-50 dark:bg-[#000c18]">
        <div className="text-center max-w-md w-full p-6 sm:p-8 bg-white dark:bg-neutral-900 rounded-2xl shadow-lg border border-gray-200 dark:border-neutral-800">
          <div className="text-5xl font-extrabold text-red-500 dark:text-red-400 mb-2">
            404
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Shared Code Not Found
          </h2>
          <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 break-words">
            {errorMessage || "The shared code link does not exist or has been removed."}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={fetchSharedCode}
              className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-gray-800 dark:text-gray-200 rounded-lg font-medium text-sm cursor-pointer transition"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm cursor-pointer transition"
            >
              Open ONLINE IDE
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 overflow-x-hidden">
      {/* Header Metadata Card */}
      <div className="bg-white dark:bg-neutral-900 border border-gray-200 dark:border-neutral-800 rounded-xl shadow-sm p-4 sm:p-5 mb-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/50">
                <IconComponent className="w-3.5 h-3.5 shrink-0" />
                {displayLangName}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-900/25 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/50">
                Public · Read-only
              </span>
            </div>

            <h1 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white break-words">
              {title || displayFilename}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1 font-mono break-all">
                <FiFile className="w-3.5 h-3.5 shrink-0" />
                {displayFilename}
              </span>
              {formattedCreatedAt && (
                <span className="inline-flex items-center gap-1">
                  <FiCalendar className="w-3.5 h-3.5 shrink-0" />
                  {formattedCreatedAt}
                </span>
              )}
            </div>
          </div>

          {/* Responsive Action Buttons */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition"
            >
              {copiedCode ? <MdDone className="w-4 h-4" /> : <FaCopy className="w-3.5 h-3.5" />}
              {copiedCode ? "Copied!" : "Copy Code"}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-gray-800 hover:bg-gray-900 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-white cursor-pointer transition"
            >
              <FaDownload className="w-3.5 h-3.5" />
              Download
            </button>

            <button
              type="button"
              onClick={handleOpenInEditor}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer transition col-span-2 sm:col-span-1"
            >
              <FiExternalLink className="w-3.5 h-3.5" />
              Open in ONLINE-IDE
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-gray-100 hover:bg-gray-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-gray-800 dark:text-gray-200 border border-gray-300 dark:border-neutral-700 cursor-pointer transition"
            >
              {copiedLink ? <MdDone className="w-4 h-4 text-emerald-600" /> : <FiClipboard className="w-3.5 h-3.5" />}
              {copiedLink ? "Link Copied!" : "Copy Link"}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium bg-[#25D366] hover:bg-[#20ba5a] text-white no-underline transition"
            >
              <FaWhatsapp className="w-4 h-4" />
              WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Read-Only Code Viewer */}
      <div className="w-full rounded-xl overflow-hidden border border-gray-200 dark:border-neutral-800 shadow-sm bg-white dark:bg-[#1e1e1e]">
        <div className="flex items-center justify-between px-3 sm:px-4 py-2 bg-gray-100 dark:bg-neutral-800 border-b border-gray-200 dark:border-neutral-700 text-xs text-gray-600 dark:text-gray-300">
          <span className="font-mono truncate">{displayFilename}</span>
          <span className="shrink-0 ml-2">{code.split("\n").length} lines</span>
        </div>

        <div className="w-full h-[60vh] sm:h-[68vh] min-h-[320px] max-w-full overflow-x-auto">
          <MonacoEditor
            height="100%"
            language={monacoLanguage}
            value={code}
            theme={isDarkMode ? "vs-dark" : "vs-light"}
            loading={
              <div className="flex items-center justify-center h-full text-sm text-gray-500">
                <FaSpinner className="mr-2 animate-spin" /> Loading editor...
              </div>
            }
            options={{
              readOnly: true,
              domReadOnly: true,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: "off",
              automaticLayout: true,
              fontSize: 13,
              lineNumbers: "on",
              scrollbar: {
                horizontal: "auto",
                vertical: "auto",
                handleMouseWheel: true,
              },
              padding: { top: 12, bottom: 12 },
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default ShareEditor;
