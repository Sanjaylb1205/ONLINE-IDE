import { useState } from "react";
import Header from "./Header";
import Footer from "./Footer";
import Sidebar from "./Sidebar";
import EditorRoutes from "../routes/EditorRoutes";
import { useLocation } from "react-router-dom";
import FloatingAIAssistant from "./FloatingAIAssistant";
import { BsRobot, BsX } from "react-icons/bs";

const MainBody = ({ isDarkMode, toggleTheme }) => {
  const location = useLocation();
  const isAuthPage = ["/login", "/register", "/forgot-password"].includes(location.pathname);
  
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false);
  const toggleAIAssistant = () => setIsAIAssistantOpen(!isAIAssistantOpen);

  return (
    <div className="min-h-screen flex bg-[#f8f9fa] dark:bg-gray-900 dark:text-white select-none dark:[color-scheme:dark] overflow-hidden">
      {!isAuthPage && <Sidebar onAIAssistantClick={toggleAIAssistant} />}
      <div className="flex flex-col flex-grow overflow-y-auto w-full relative">
        <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
        <EditorRoutes isDarkMode={isDarkMode} />
        <Footer />
        
        {/* Floating AI Assistant Widget */}
        {!isAuthPage && (
          <>
            <FloatingAIAssistant isOpen={isAIAssistantOpen} onClose={() => setIsAIAssistantOpen(false)} />
            
            {/* FAB to toggle AI Assistant */}
            <button
              onClick={toggleAIAssistant}
              className={`fixed bottom-6 right-6 w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg transition-all duration-300 z-[60] ${
                isAIAssistantOpen 
                  ? "bg-gray-800 hover:bg-gray-900 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200" 
                  : "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/30"
              }`}
            >
              {isAIAssistantOpen ? (
                <BsX className="text-3xl" />
              ) : (
                <BsRobot className="text-2xl" />
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default MainBody;
