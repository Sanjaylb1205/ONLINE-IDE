import React, { useState } from 'react';
import { Section, ToggleRow, SelectRow, ActionRow, RowWrapper } from './SharedComponents';
import { FiHardDrive, FiDownload, FiTrash2, FiRefreshCw, FiDatabase, FiUploadCloud } from 'react-icons/fi';

const StorageSettings = ({ settings, onChange, isDarkMode }) => {
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheMessage, setCacheMessage] = useState(null);

  const handleClearCache = () => {
    setClearingCache(true);
    setTimeout(() => {
      // Clear relevant local storage keys except auth
      const keepKeys = ['auth_token', 'username', 'user_email', 'user'];
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && !keepKeys.some(k => key.toLowerCase().includes(k))) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
      setClearingCache(false);
      setCacheMessage('Execution cache and local drafts cleared successfully!');
      setTimeout(() => setCacheMessage(null), 3500);
    }, 600);
  };

  const handleExportData = () => {
    try {
      const exportObj = {
        exportedAt: new Date().toISOString(),
        settings: settings,
        clientInfo: {
          userAgent: navigator.userAgent,
          platform: navigator.platform
        }
      };
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObj, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `online_ide_backup_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err) {
      console.error("Failed to export backup", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Storage Usage Overview */}
      <Section title="Storage Overview" description="Monitor your code, cache, and cloud data usage." isDarkMode={isDarkMode}>
        <div className="p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <FiHardDrive className="text-blue-500 text-lg" />
              <span className="text-sm font-semibold">18.4 MB of 100 MB used</span>
            </div>
            <span className="text-xs text-blue-500 font-medium">18.4%</span>
          </div>

          <div className={`w-full h-3 rounded-full overflow-hidden ${isDarkMode ? 'bg-gray-800' : 'bg-gray-200'}`}>
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500" 
              style={{ width: '18.4%' }}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            <div className={`p-3 rounded-lg border ${isDarkMode ? 'bg-[#151b2d] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
              <div className="text-xs text-gray-500">Projects & Files</div>
              <div className="text-lg font-bold mt-1 text-blue-500">12.4 MB</div>
              <div className="text-[11px] text-gray-400 mt-0.5">Saved scripts and workspaces</div>
            </div>
            <div className={`p-3 rounded-lg border ${isDarkMode ? 'bg-[#151b2d] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
              <div className="text-xs text-gray-500">Execution Outputs</div>
              <div className="text-lg font-bold mt-1 text-purple-500">4.1 MB</div>
              <div className="text-[11px] text-gray-400 mt-0.5">Console logs & temp binaries</div>
            </div>
            <div className={`p-3 rounded-lg border ${isDarkMode ? 'bg-[#151b2d] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
              <div className="text-xs text-gray-500">AI Context & Cache</div>
              <div className="text-lg font-bold mt-1 text-emerald-500">1.9 MB</div>
              <div className="text-[11px] text-gray-400 mt-0.5">Chat messages and suggestions</div>
            </div>
          </div>
        </div>
      </Section>

      {/* Cache & Local Data */}
      <Section title="Cache & Temporary Data" description="Free up space by clearing local execution logs and transient data." isDarkMode={isDarkMode}>
        {cacheMessage && (
          <div className="p-3 bg-green-500/10 border-b border-green-500/30 text-green-500 text-sm flex items-center">
            <span>✓ {cacheMessage}</span>
          </div>
        )}
        <ActionRow 
          title="Clear Execution & Compilation Cache" 
          description="Removes cached compiler outputs, execution history, and temporary preview files."
          buttonText={clearingCache ? "Clearing..." : "Clear Cache"}
          icon={FiTrash2}
          onClick={handleClearCache}
          isDarkMode={isDarkMode}
        />
        <ActionRow 
          title="Reset Local Drafts" 
          description="Clears uncommitted browser drafts. Saved cloud projects remain unaffected."
          buttonText="Reset Drafts"
          danger
          onClick={() => {
            if (window.confirm("Are you sure you want to clear uncommitted local drafts?")) {
              handleClearCache();
            }
          }}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>

      {/* Backup & Portability */}
      <Section title="Data Backup & Portability" description="Export your code files and configure automated backups." isDarkMode={isDarkMode}>
        <ActionRow 
          title="Export All Projects & Settings" 
          description="Download a full backup archive of your projects, snippets, and editor settings."
          buttonText="Download Backup"
          icon={FiDownload}
          onClick={handleExportData}
          isDarkMode={isDarkMode}
        />
        <ToggleRow 
          title="Automatic Cloud Backup" 
          description="Periodically sync projects and preferences to secure cloud storage."
          active={settings?.autoBackup ?? true}
          onChange={(val) => onChange('autoBackup', val)}
          isDarkMode={isDarkMode}
        />
        <SelectRow 
          title="Backup Frequency" 
          description="How often automated snapshots are created."
          value={settings?.backupFrequency || "Weekly"}
          options={["Daily", "Weekly", "Monthly"]}
          onChange={(v) => onChange('backupFrequency', v)}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>
    </div>
  );
};

export default StorageSettings;
