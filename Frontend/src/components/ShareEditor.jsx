import { useEffect, useState, useCallback, useRef } from "react";
import { useParams } from "react-router-dom";
import NotFound from "../pages/NotFound";
import CodeEditor from "./CodeEditor";
import { apiFetch } from "../utils/apifetch";
import { getSwal } from "../utils/swal";
import {
  SESSION_STORAGE_FETCH_STATUS_KEY,
  SESSION_STORAGE_SHARELINKS_KEY,
  LOCAL_STORAGE_TOKEN_KEY,
  TEMP_SHARE_API_URL,
  GENAI_API_URL,
  BACKEND_API_URL,
  getPublicShareUrl,
  generateShareMessage,
} from "../utils/constants";
import { normalizeLanguageId } from "../utils/languages";
import { copyTextToClipboard } from "../utils/shareModal";
import { FaSpinner, FaGolang, FaCss3Alt } from "react-icons/fa6";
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
import { FiClipboard, FiShare2 } from "react-icons/fi";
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

const UUID_FORMAT_RE = /^([a-zA-Z0-9_.-]+-)?[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

const isUUIDMatch = (inputString) => {
  if (!inputString || typeof inputString !== "string") return false;
  return UUID_FORMAT_RE.test(inputString.trim());
};

const ShareEditor = ({ isDarkMode }) => {
  const params = useParams();
  const rawShareId = params.language && params.shareId
    ? `${params.language}-${params.shareId}`
    : params.shareId || "";
  const shareId = rawShareId.trim();

  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [state, setState] = useState({
    code: "",
    language: "",
    expiryTime: null,
    title: "",
    shareIdNotFound: false,
    errorMessage: "",
    loading: true,
  });

  const copyBtnTimeout = useRef(null);
  const copyMsgTimeout = useRef(null);

  const { code, language, expiryTime, title, shareIdNotFound, errorMessage, loading } = state;

  const icon = languageIcons[language] || null;

  const formattedTitle = title
    ? `${title.charAt(0).toUpperCase()}${
        title.length > 30
          ? title.slice(1, 30) + "..." + title.slice(-3)
          : title.slice(1)
      }`
    : "";

  const formattedExpiryTime = expiryTime
    ? new Date(expiryTime).toLocaleString()
    : "";

  const deleteSharedLink = async (targetShareId) => {
    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      if (!token) return;

      const linkResponse = await apiFetch(`${BACKEND_API_URL}/api/sharedLink`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ shareId: targetShareId }),
      });

      if (linkResponse.ok) {
        sessionStorage.removeItem(SESSION_STORAGE_SHARELINKS_KEY);
      }
    } catch (_) {
      // Non-blocking cleanup
    }
  };

  const fetchCode = useCallback(async () => {
    if (!shareId) {
      setState((prev) => ({
        ...prev,
        shareIdNotFound: true,
        errorMessage: "No share identifier was provided in the link.",
        loading: false,
      }));
      return;
    }

    const fetchStatus = sessionStorage.getItem(
      SESSION_STORAGE_FETCH_STATUS_KEY
    );

    if (fetchStatus === "true") {
      const cachedData = sessionStorage.getItem(shareId);

      if (cachedData) {
        const { code, language, expiry_time, title } = JSON.parse(cachedData);

        setState({
          code: code || "",
          language: (language || "").toLowerCase(),
          expiryTime: expiry_time,
          title: title || "",
          shareIdNotFound: false,
          errorMessage: "",
          loading: false,
        });
        return;
      }
    }

    try {
      setState((prev) => ({ ...prev, loading: true }));
      const response = await fetch(`${TEMP_SHARE_API_URL}/file/${shareId}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "X-File-ID": `${shareId}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const normLang = normalizeLanguageId(data.language);

        setState({
          code: data.code || "",
          language: normLang,
          expiryTime: data.expiry_time,
          title: data.title || "",
          shareIdNotFound: false,
          errorMessage: "",
          loading: false,
        });

        sessionStorage.setItem(
          shareId,
          JSON.stringify({
            code: data.code,
            language: data.language,
            expiry_time: data.expiry_time,
            title: data.title,
          })
        );
        sessionStorage.setItem(SESSION_STORAGE_FETCH_STATUS_KEY, "true");
      } else {
        let errMessage = "This shared link does not exist or has expired.";
        try {
          const errData = await response.json();
          if (errData?.error || errData?.message) {
            errMessage = errData.error || errData.message;
          }
        } catch (_) {}

        setState({
          code: "",
          language: "",
          expiryTime: null,
          title: "",
          shareIdNotFound: true,
          errorMessage: errMessage,
          loading: false,
        });

        deleteSharedLink(shareId);
        sessionStorage.setItem(SESSION_STORAGE_FETCH_STATUS_KEY, "false");
      }
    } catch (error) {
      setState({
        code: "",
        language: "",
        expiryTime: null,
        title: "",
        shareIdNotFound: true,
        errorMessage: "Unable to load shared code. Please check your connection and try again.",
        loading: false,
      });

      deleteSharedLink(shareId);
      sessionStorage.setItem(SESSION_STORAGE_FETCH_STATUS_KEY, "false");
    }
  }, [shareId]);

  useEffect(() => {
    if (!isUUIDMatch(shareId)) {
      setState({
        code: "",
        language: "",
        expiryTime: null,
        title: "",
        shareIdNotFound: true,
        errorMessage: "The link format is invalid.",
        loading: false,
      });
      return;
    }

    const cachedData = sessionStorage.getItem(shareId);

    if (cachedData) {
      const { expiry_time } = JSON.parse(cachedData);
      const expiryDate = new Date(expiry_time);
      const currentDate = new Date();

      if (expiryDate < currentDate) {
        sessionStorage.removeItem(shareId);
        sessionStorage.setItem(SESSION_STORAGE_FETCH_STATUS_KEY, "false");
        setState({
          code: "",
          language: "",
          expiryTime: null,
          title: "",
          shareIdNotFound: true,
          errorMessage: "This share link has expired.",
          loading: false,
        });
        deleteSharedLink(shareId);
        return;
      }

      const { code, language, title } = JSON.parse(cachedData);
      setState({
        code: code || "",
        language: (language || "").toLowerCase(),
        expiryTime: expiry_time,
        title: title || "",
        shareIdNotFound: false,
        errorMessage: "",
        loading: false,
      });
      return;
    }

    fetchCode();
  }, [shareId, fetchCode]);

  const handleCopyLink = async () => {
    if (!loading) {
      const shareLink = getPublicShareUrl(shareId);
      await copyTextToClipboard(shareLink.toString());

      if (copyBtnTimeout.current) clearTimeout(copyBtnTimeout.current);
      setCopiedLink(true);
      copyBtnTimeout.current = setTimeout(() => {
        setCopiedLink(false);
      }, 1500);
    }
  };

  const handleCopyShareMessage = async () => {
    if (!loading) {
      const shareLink = getPublicShareUrl(shareId);
      const shareMessage = generateShareMessage(shareLink);
      await copyTextToClipboard(shareMessage);

      if (copyMsgTimeout.current) clearTimeout(copyMsgTimeout.current);
      setCopiedMsg(true);
      copyMsgTimeout.current = setTimeout(() => {
        setCopiedMsg(false);
      }, 1500);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] px-2 bg-gray-100 dark:bg-[#000c18]">
        <div className="flex items-center text-lg text-gray-500 font-medium">
          <span>Loading</span>
          <FaSpinner className="ml-2 animate-spin" />
        </div>
      </div>
    );
  }

  if (shareIdNotFound) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] px-4 bg-gray-100 dark:bg-[#000c18]">
        <div className="text-center max-w-md p-8 bg-white dark:bg-neutral-900 rounded-xl shadow-lg border border-gray-200 dark:border-neutral-800">
          <h2 className="text-3xl font-bold text-red-500 dark:text-red-400 mb-3">
            Link Unavailable
          </h2>
          <p className="mt-3 text-base text-gray-700 dark:text-gray-300">
            {state.errorMessage || "The shared code link does not exist or has expired."}
          </p>
          <div className="mt-6 flex justify-center">
            <button
              onClick={() => window.location.href = "/"}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer flex items-center space-x-2 transition duration-200"
            >
              <span>Go to Editor</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {expiryTime && title && (
        <div className="ml-5 text-sm text-gray-500 select-text font-medium pt-3 flex flex-col sm:flex-row sm:items-center sm:justify-start">
          <div className="mb-2 sm:mb-0">
            <span className="mr-2">Title:</span>
            <span title={title}>{formattedTitle}</span>
          </div>
          <div className="flex items-center">
            <span className="mr-2 sm:ml-4">Expires on:</span>
            <span>{formattedExpiryTime}</span>
          </div>
          <div className="mt-2 select-none items-center sm:mt-0 sm:ml-4 flex items-center gap-3">
            <button
              onClick={handleCopyLink}
              title="Click to copy the link"
              className="flex items-center cursor-pointer text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium transition"
            >
              {copiedLink ? (
                <MdDone className="mr-1" />
              ) : (
                <FiClipboard className="mr-1" />
              )}
              {copiedLink ? "Link Copied!" : "Copy Link"}
            </button>

            <button
              onClick={handleCopyShareMessage}
              title="Click to copy the full share message"
              className="flex items-center cursor-pointer text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-medium transition"
            >
              {copiedMsg ? (
                <MdDone className="mr-1" />
              ) : (
                <FiShare2 className="mr-1" />
              )}
              {copiedMsg ? "Message Copied!" : "Copy Share Message"}
            </button>
          </div>
        </div>
      )}

      <CodeEditor
        shareIdData={shareId}
        title={title}
        language={language}
        reactIcon={icon}
        apiEndpoint={`${GENAI_API_URL}/get-output`}
        isDarkMode={isDarkMode}
        defaultCode={code}
      />
    </div>
  );
};

export default ShareEditor;
