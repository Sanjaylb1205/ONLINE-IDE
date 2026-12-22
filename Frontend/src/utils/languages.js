import languagesData from "./languagesConfig.json";

/**
 * Central Language Registry for Online IDE
 * 
 * Supports all 43 languages exactly as specified.
 * Single source of truth for generation, Monaco editor, execution runtime,
 * and compiler specifications.
 */

export const ALL_43_LANGUAGES = languagesData.map((lang) => ({
  ...lang,
  // Backward compatibility aliases
  monacoLanguage: lang.monacoId,
  fileExtension: lang.extension,
  runtimeKey: lang.runtime,
}));

// Quick lookup maps
const idMap = new Map();
const aliasMap = new Map();

ALL_43_LANGUAGES.forEach((lang) => {
  idMap.set(lang.id, lang);
  aliasMap.set(lang.id.toLowerCase(), lang);
  aliasMap.set(lang.name.toLowerCase(), lang);
  if (lang.generationLanguage) {
    aliasMap.set(lang.generationLanguage.toLowerCase(), lang);
  }
  if (lang.aliases) {
    lang.aliases.forEach((alias) => {
      aliasMap.set(alias.toLowerCase(), lang);
    });
  }
});

/**
 * Normalizes any language string/alias to its canonical language object.
 * Returns standard C language fallback if unknown.
 */
export const getLanguageConfig = (langInput) => {
  if (!langInput) return ALL_43_LANGUAGES[0];
  const cleaned = String(langInput).trim().toLowerCase();
  return (
    aliasMap.get(cleaned) ||
    idMap.get(cleaned) || {
      id: cleaned,
      name: cleaned.charAt(0).toUpperCase() + cleaned.slice(1),
      monacoId: cleaned,
      monacoLanguage: cleaned,
      extension: `.${cleaned}`,
      fileExtension: `.${cleaned}`,
      defaultFileName: `main.${cleaned}`,
      generationLanguage: cleaned.charAt(0).toUpperCase() + cleaned.slice(1),
      executionProvider: "judge0",
      runtime: cleaned,
      runtimeKey: cleaned,
      compilerInfo: "Standard Runtime",
      judge0Id: null,
      stdinSupported: true,
      timeout: 10000,
      memoryLimit: 128000,
      routePath: `/${cleaned}`,
      aliases: [cleaned],
    }
  );
};

/**
 * Returns canonical language ID (e.g., 'c', 'cpp', 'python', 'csharp', 'mql', etc.)
 */
export const normalizeLanguageId = (langInput) => {
  return getLanguageConfig(langInput).id;
};

/**
 * Returns canonical display name (e.g., 'C++', 'Python', 'MongoDB Query Language (MQL)', etc.)
 */
export const getLanguageDisplayName = (langInput) => {
  return getLanguageConfig(langInput).name;
};

/**
 * Returns Monaco language ID for syntax highlighting
 */
export const getMonacoLanguageId = (langInput) => {
  return getLanguageConfig(langInput).monacoId;
};

/**
 * Returns standard file extension (e.g. '.py', '.cpp', '.java')
 */
export const getFileExtension = (langInput) => {
  return getLanguageConfig(langInput).extension;
};

/**
 * Returns default file name (e.g. 'main.py', 'Program.cs')
 */
export const getDefaultFileName = (langInput) => {
  return getLanguageConfig(langInput).defaultFileName;
};

/**
 * Returns execution provider (e.g. 'judge0', 'pglite', 'mysql-sandbox', etc.)
 */
export const getExecutionProvider = (langInput) => {
  return getLanguageConfig(langInput).executionProvider;
};

/**
 * Returns runtime identifier
 */
export const getRuntime = (langInput) => {
  return getLanguageConfig(langInput).runtime;
};

/**
 * Returns compiler / version description
 */
export const getCompilerInfo = (langInput) => {
  return getLanguageConfig(langInput).compilerInfo;
};

/**
 * Returns whether stdin is supported
 */
export const isStdinSupported = (langInput) => {
  return Boolean(getLanguageConfig(langInput).stdinSupported);
};
