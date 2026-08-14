const mongoose = require('mongoose');

const userSettingsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  
  // Editor
  fontFamily: { type: String, default: "Fira Code" },
  fontSize: { type: String, default: "14px" },
  lineHeight: { type: String, default: "24px" },
  tabSize: { type: String, default: "4" },
  wordWrap: { type: Boolean, default: true },
  lineNumbers: { type: Boolean, default: true },
  minimap: { type: Boolean, default: true },
  autoIndentation: { type: Boolean, default: true },
  autoClosingBrackets: { type: Boolean, default: true },
  autoClosingQuotes: { type: Boolean, default: true },
  autoSave: { type: Boolean, default: true },
  formatOnSave: { type: Boolean, default: true },
  trimTrailingWhitespace: { type: Boolean, default: true },
  codeFolding: { type: Boolean, default: true },
  autoComplete: { type: Boolean, default: true },
  parameterHints: { type: Boolean, default: true },
  intelliSenseSuggestions: { type: Boolean, default: true },
  cursorStyle: { type: String, default: "Line" },
  cursorBlinking: { type: String, default: "Blink" },
  smoothScrolling: { type: Boolean, default: true },

  // Appearance
  theme: { type: String, default: "Dark" },
  accentColor: { type: String, default: "Purple" },
  sidebarPosition: { type: String, default: "Left" },
  compactMode: { type: Boolean, default: false },
  uiDensity: { type: String, default: "Comfortable" },
  borderRadius: { type: String, default: "Medium" },
  animationSpeed: { type: String, default: "Normal" },
  enableGlassmorphism: { type: Boolean, default: true },
  backgroundBlur: { type: String, default: "Medium" },
  editorBackgroundOpacity: { type: String, default: "100%" },
  customWallpaper: { type: String, default: "" },
  iconSize: { type: String, default: "Medium" },
  fontStyle: { type: String, default: "Normal" },
  zoomLevel: { type: String, default: "100%" },

  // Keybindings
  keymap: { type: String, default: "VS Code" },
  vimMode: { type: Boolean, default: false },
  emacsMode: { type: Boolean, default: false },
  
  // Account
  profilePicture: { type: String, default: "" },
  username: { type: String, default: "Guest" },
  fullName: { type: String, default: "" },
  email: { type: String, default: "guest@example.com" },
  twoFactorAuth: { type: Boolean, default: false },

  // Privacy & Security
  dataEncryption: { type: Boolean, default: true },
  privateProjects: { type: Boolean, default: true },
  publicProfile: { type: Boolean, default: false },
  allowAnalytics: { type: Boolean, default: true },
  cookiePreferences: { type: String, default: "Strict" },
  accountRecoveryEmail: { type: String, default: "" },

  // Integrations
  openAiApiKey: { type: String, default: "" },
  geminiApiKey: { type: String, default: "" },
  claudeApiKey: { type: String, default: "" },
  huggingFaceToken: { type: String, default: "" },
  discordWebhook: { type: String, default: "" },
  slackWebhook: { type: String, default: "" },
  googleConnected: { type: Boolean, default: false },
  githubConnected: { type: Boolean, default: false },
  gitlabConnected: { type: Boolean, default: false },
  bitbucketConnected: { type: Boolean, default: false },
  googleDriveConnected: { type: Boolean, default: false },
  oneDriveConnected: { type: Boolean, default: false },
  dropboxConnected: { type: Boolean, default: false },

  // Notifications
  emailNotifications: { type: Boolean, default: true },
  pushNotifications: { type: Boolean, default: false },
  desktopNotifications: { type: Boolean, default: true },
  aiCompletionAlerts: { type: Boolean, default: true },
  sharedProjectAlerts: { type: Boolean, default: true },
  loginAlerts: { type: Boolean, default: true },
  systemUpdates: { type: Boolean, default: true },
  weeklySummary: { type: Boolean, default: false },
  soundEffects: { type: Boolean, default: false },

  // Storage
  automaticBackup: { type: Boolean, default: true },
  backupFrequency: { type: String, default: "Daily" },

  // Advanced
  developerMode: { type: Boolean, default: false },
  experimentalFeatures: { type: Boolean, default: false },
  hardwareAcceleration: { type: Boolean, default: true },
  gpuRendering: { type: Boolean, default: true },
  memoryLimit: { type: String, default: "4GB" },
  executionTimeout: { type: String, default: "30s" },
  defaultShell: { type: String, default: "bash" },
  proxyConfiguration: { type: String, default: "" },
  apiEndpoint: { type: String, default: "Default" },
  debugMode: { type: Boolean, default: false },
  errorLogging: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('UserSettings', userSettingsSchema);
