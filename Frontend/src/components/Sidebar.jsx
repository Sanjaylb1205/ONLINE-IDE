import { Link, useLocation } from "react-router-dom";
import { FiHome, FiFolder, FiSettings, FiHelpCircle } from "react-icons/fi";
import { BsCodeSlash, BsStars, BsLightningChargeFill } from "react-icons/bs";
import { BiCodeBlock } from "react-icons/bi";
import { LOCAL_STORAGE_USERNAME_KEY } from "../utils/constants";

const Sidebar = ({ onAIAssistantClick }) => {
  const location = useLocation();
  const username = localStorage.getItem(LOCAL_STORAGE_USERNAME_KEY) || "Guest";
  const initial = username ? username.charAt(0).toUpperCase() : "G";

  const navItems = [
    { name: "Home", path: "/", icon: <FiHome className="text-xl" /> },
    { name: "My Codes", path: "/my-codes", icon: <BiCodeBlock className="text-xl" /> },
    { name: "Files", path: "/files", icon: <FiFolder className="text-xl" /> },
    { name: "AI Assistant", onClick: onAIAssistantClick, icon: <BsStars className="text-xl" /> },
    { name: "Settings", path: "/settings", icon: <FiSettings className="text-xl" /> },
    { name: "Help & Support", path: "/help", icon: <FiHelpCircle className="text-xl" /> },
  ];

  return (
    <aside className="w-[280px] h-screen hidden md:flex flex-col justify-between bg-white/50 dark:bg-[#15192b]/50 backdrop-blur-xl border-r border-gray-200 dark:border-white/5 p-6 flex-shrink-0 relative z-20">
      <div>
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg">
            <BsCodeSlash className="text-xl font-bold" />
          </div>
          <div>
            <span className="text-xl font-bold text-gray-900 dark:text-white tracking-wide">
              Online IDE
            </span>
            <span className="text-[0.6rem] ml-2 font-semibold text-indigo-500 bg-indigo-500/10 dark:text-indigo-300 dark:bg-indigo-500/20 px-2 py-0.5 rounded-full uppercase">
              v2.0
            </span>
          </div>
        </Link>

        {/* Navigation */}
        <nav className="space-y-2">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            
            if (item.onClick) {
              return (
                <button
                  key={item.name}
                  onClick={item.onClick}
                  className="w-full flex items-center space-x-4 px-4 py-3 rounded-xl transition-all duration-300 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white"
                >
                  {item.icon}
                  <span>{item.name}</span>
                </button>
              );
            }

            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center space-x-4 px-4 py-3 rounded-xl transition-all duration-300 ${
                  isActive
                    ? "bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-semibold shadow-sm"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                {item.icon}
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-4">
        {/* User Profile Card */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#1a1f33] border border-gray-100 dark:border-white/5 shadow-sm flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md flex-shrink-0">
            {initial}
          </div>
          <div className="flex flex-col truncate">
            <span className="text-sm font-bold text-gray-900 dark:text-white truncate">
              {username}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
              {username.toLowerCase()}@example.com
            </span>
            <div className="mt-1 flex items-center space-x-1 text-[0.65rem] font-semibold text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-500/20 w-fit px-2 py-0.5 rounded-full">
              <BsStars />
              <span>Pro Plan</span>
            </div>
          </div>
        </div>

        {/* Pro Tip Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-gray-50 to-white dark:from-[#1a1f33] dark:to-[#1f2640] border border-gray-100 dark:border-white/5 shadow-sm relative overflow-hidden">
          <div className="absolute -top-4 -right-4 w-16 h-16 bg-yellow-400/10 rounded-full blur-xl"></div>
          <div className="flex items-center space-x-2 mb-2">
            <BsLightningChargeFill className="text-yellow-500" />
            <span className="text-sm font-bold text-gray-900 dark:text-white">Pro Tip</span>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
            Use AI Assistant to generate, explain & optimize your code faster.
          </p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
