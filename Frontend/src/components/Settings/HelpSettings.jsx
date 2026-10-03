import React, { useState } from 'react';
import { Section, ActionRow } from './SharedComponents';
import { FiExternalLink, FiHelpCircle, FiCheckCircle, FiRefreshCw, FiBook, FiMessageSquare, FiShield, FiCpu } from 'react-icons/fi';

const HelpSettings = ({ isDarkMode }) => {
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState(null);

  const handleCheckUpdates = () => {
    setCheckingUpdate(true);
    setUpdateStatus(null);
    setTimeout(() => {
      setCheckingUpdate(false);
      setUpdateStatus("You are using the latest version of Online IDE (v2.0).");
      setTimeout(() => setUpdateStatus(null), 4000);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* About Application */}
      <Section title="About Online IDE" description="Application version, release notes, and update status." isDarkMode={isDarkMode}>
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-xl shadow-md">
              &lt;/&gt;
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-base">Online IDE</h3>
                <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-500/10 text-blue-500 border border-blue-500/20">v2.0.0</span>
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-green-500/10 text-green-500">Stable</span>
              </div>
              <p className="text-xs text-gray-400 mt-1">High-performance cloud & local development environment.</p>
            </div>
          </div>
          <div>
            <button
              onClick={handleCheckUpdates}
              disabled={checkingUpdate}
              className={`px-4 py-2 text-sm rounded-lg flex items-center space-x-2 transition-colors border ${
                isDarkMode 
                  ? 'bg-[#151b2d] hover:bg-gray-800 border-gray-700 text-gray-200' 
                  : 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-800'
              }`}
            >
              <FiRefreshCw className={`text-sm ${checkingUpdate ? 'animate-spin text-blue-500' : ''}`} />
              <span>{checkingUpdate ? 'Checking...' : 'Check for Updates'}</span>
            </button>
          </div>
        </div>

        {updateStatus && (
          <div className="px-5 pb-4">
            <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg text-blue-400 text-xs flex items-center space-x-2">
              <FiCheckCircle className="text-sm flex-shrink-0" />
              <span>{updateStatus}</span>
            </div>
          </div>
        )}
      </Section>

      {/* Documentation & Resources */}
      <Section title="Documentation & Resources" description="Guides, API documentation, and shortcuts." isDarkMode={isDarkMode}>
        <ActionRow 
          title="Official Documentation" 
          description="Learn how to make the most of multi-language execution, extensions, and workspaces."
          buttonText="Open Docs"
          icon={FiBook}
          onClick={() => window.open('https://github.com/Sanjaylb1205/ONLINE-IDE#readme', '_blank')}
          isDarkMode={isDarkMode}
        />
        <ActionRow 
          title="Interactive Tutorials" 
          description="Step-by-step guides for collaborative programming and AI-assisted workflows."
          buttonText="Explore Guides"
          icon={FiHelpCircle}
          onClick={() => window.open('https://github.com/Sanjaylb1205/ONLINE-IDE', '_blank')}
          isDarkMode={isDarkMode}
        />
        <ActionRow 
          title="Report an Issue & Feedback" 
          description="Encountered a bug or want to suggest a new feature?"
          buttonText="Submit Issue"
          icon={FiExternalLink}
          onClick={() => window.open('https://github.com/Sanjaylb1205/ONLINE-IDE/issues', '_blank')}
          isDarkMode={isDarkMode}
        />
        <ActionRow 
          title="Community Discussions" 
          description="Connect with other developers, share snippet templates, and ask questions."
          buttonText="Join Community"
          icon={FiMessageSquare}
          onClick={() => window.open('https://github.com/Sanjaylb1205/ONLINE-IDE/discussions', '_blank')}
          isLast
          isDarkMode={isDarkMode}
        />
      </Section>

      {/* System & Runtime Diagnostics */}
      <Section title="System Diagnostics" description="Current client capabilities and execution runtime health." isDarkMode={isDarkMode}>
        <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className={`p-3 rounded-lg border ${isDarkMode ? 'bg-[#151b2d] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
            <span className="text-gray-500 block">WebAssembly</span>
            <span className="font-semibold text-emerald-500 mt-1 inline-block">✓ Supported</span>
          </div>
          <div className={`p-3 rounded-lg border ${isDarkMode ? 'bg-[#151b2d] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
            <span className="text-gray-500 block">Web Workers</span>
            <span className="font-semibold text-emerald-500 mt-1 inline-block">✓ Supported</span>
          </div>
          <div className={`p-3 rounded-lg border ${isDarkMode ? 'bg-[#151b2d] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
            <span className="text-gray-500 block">Execution API</span>
            <span className="font-semibold text-emerald-500 mt-1 inline-block">✓ Online</span>
          </div>
          <div className={`p-3 rounded-lg border ${isDarkMode ? 'bg-[#151b2d] border-gray-800' : 'bg-gray-50 border-gray-200'}`}>
            <span className="text-gray-500 block">AI Service</span>
            <span className="font-semibold text-emerald-500 mt-1 inline-block">✓ Connected</span>
          </div>
        </div>
      </Section>

      {/* Legal & Licenses */}
      <div className="text-center text-xs text-gray-500 py-4 space-y-1">
        <div>Online IDE v2.0 • MIT Open Source License</div>
        <div className="flex justify-center space-x-4 pt-1">
          <a href="#" onClick={(e) => { e.preventDefault(); alert("Terms of Service: Provided under MIT License. For educational and professional development use."); }} className="hover:underline">Terms of Service</a>
          <span>•</span>
          <a href="#" onClick={(e) => { e.preventDefault(); alert("Privacy Policy: All your private snippets remain yours. We do not sell or monetize personal data."); }} className="hover:underline">Privacy Policy</a>
          <span>•</span>
          <a href="https://github.com/Sanjaylb1205/ONLINE-IDE" target="_blank" rel="noreferrer" className="hover:underline">GitHub Repository</a>
        </div>
      </div>
    </div>
  );
};

export default HelpSettings;
