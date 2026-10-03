const mongoose = require('mongoose');

const userSettingsSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  
  // 1. General
  defaultLanguage: { type: String, default: "javascript" },
  autoSave: { type: Boolean, default: true },
  autoSaveInterval: { type: String, default: "30s" },
  restoreLastOpened: { type: Boolean, default: true },
  confirmCloseUnsaved: { type: Boolean, default: true },

  // 2. Editor
  theme: { type: String, default: "Dark" }, // Shared with Appearance
  fontFamily: { type: String, default: "Fira Code" },
  fontSize: { type: String, default: "14" },
  tabSize: { type: String, default: "4" },
  insertSpaces: { type: Boolean, default: true },
  wordWrap: { type: Boolean, default: true },
  lineNumbers: { type: Boolean, default: true },
  minimap: { type: Boolean, default: true },
  autoClosingBrackets: { type: Boolean, default: true },
  autoClosingQuotes: { type: Boolean, default: true },
  autoComplete: { type: Boolean, default: true },
  formatOnSave: { type: Boolean, default: true },
  cursorStyle: { type: String, default: "Line" },
  cursorBlinking: { type: String, default: "Blink" },
  codeFolding: { type: Boolean, default: true },

  // 3. Code Execution
  executionTimeout: { type: String, default: "10s" },
  maxOutputSize: { type: String, default: "1MB" },
  clearOutputBeforeExecution: { type: Boolean, default: true },
  autoRunCode: { type: Boolean, default: false },
  showExecutionTime: { type: Boolean, default: true },
  showMemoryUsage: { type: Boolean, default: false },
  stdinBehavior: { type: String, default: "Prompt" },

  // 4. Languages (Versions and behaviors)
  pythonVersion: { type: String, default: "3.10" },
  javaVersion: { type: String, default: "17" },
  cppVersion: { type: String, default: "c++17" },
  nodeVersion: { type: String, default: "18.x" },

  // 5. AI Settings
  aiEnabled: { type: Boolean, default: true },
  aiCodeGeneration: { type: Boolean, default: true },
  aiExplainCode: { type: Boolean, default: true },
  aiFixErrors: { type: Boolean, default: true },
  aiOptimizeCode: { type: Boolean, default: true },
  aiRefactorCode: { type: Boolean, default: true },
  aiResponseLength: { type: String, default: "Medium" },
  aiModelSelection: { type: String, default: "Gemini 1.5 Flash" },

  // 6. Files & Projects
  autoSaveProjects: { type: Boolean, default: true },
  fileVersioning: { type: Boolean, default: false },
  showHiddenFiles: { type: Boolean, default: false },

  // 7. Sharing
  defaultProjectVisibility: { type: String, default: "Private" },
  defaultSharePermissions: { type: String, default: "View Only" },
  allowLiveCollaboration: { type: Boolean, default: false },
  requireApprovalToJoin: { type: Boolean, default: true },
  enableShareExpiration: { type: Boolean, default: false },
  shareExpirationTime: { type: String, default: "7 Days" },

  // 8. Account (Some mirror User model, some are settings)
  profilePicture: { type: String, default: "" },
  username: { type: String, default: "Guest" },
  fullName: { type: String, default: "" },
  displayName: { type: String, default: "" },
  bio: { type: String, default: "" },

  // 9. Security & Privacy
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorAuth: { type: Boolean, default: false },
  sessionTimeout: { type: String, default: "24h" },
  showEmailOnProfile: { type: Boolean, default: false },
  allowTelemetry: { type: Boolean, default: true },

  // 10. Notifications
  emailNotifications: { type: Boolean, default: true },
  pushNotifications: { type: Boolean, default: true },
  marketingEmails: { type: Boolean, default: false },
  desktopNotifications: { type: Boolean, default: true },
  systemAlerts: { type: Boolean, default: true },
  securityAlerts: { type: Boolean, default: true },

  // 11. Keyboard Shortcuts (Keybindings)
  keymapMode: { type: String, default: "VS Code" },
  enableCustomKeybindings: { type: Boolean, default: false },

  // 12. Appearance
  appTheme: { type: String, default: "Dark" },
  accentColor: { type: String, default: "Blue" },
  animationsEnabled: { type: Boolean, default: true },
  compactMode: { type: Boolean, default: false },

  // 13. Usage & Limits
  showUsageStats: { type: Boolean, default: true },
  overageAlerts: { type: Boolean, default: true },

  // 14. Help & Support
  showTooltips: { type: Boolean, default: true },

  // 15. Advanced
  developerMode: { type: Boolean, default: false },
  hardwareAcceleration: { type: Boolean, default: true },

  // 16. Language & Region
  displayLanguage: { type: String, default: "en-US" },
  regionTimezone: { type: String, default: "UTC" },
  dateFormat: { type: String, default: "MM/DD/YYYY" },
  firstDayOfWeek: { type: String, default: "Sunday" },

  // 17. Storage & Data
  autoBackup: { type: Boolean, default: true },
  backupFrequency: { type: String, default: "Weekly" },
  soundEffects: { type: Boolean, default: false },

}, { timestamps: true });

module.exports = mongoose.model('UserSettings', userSettingsSchema);
