import Header from "./Header";
import Footer from "./Footer";
import Sidebar from "./Sidebar";
import EditorRoutes from "../routes/EditorRoutes";
import { useLocation } from "react-router-dom";

const MainBody = ({ isDarkMode, toggleTheme }) => {
  const location = useLocation();
  const isAuthPage = ["/login", "/register", "/forgot-password"].includes(location.pathname);

  return (
    <div className="min-h-screen flex bg-[#f8f9fa] dark:bg-gray-900 dark:text-white select-none dark:[color-scheme:dark] overflow-hidden">
      {!isAuthPage && <Sidebar />}
      <div className="flex flex-col flex-grow overflow-y-auto w-full relative">
        <Header isDarkMode={isDarkMode} toggleTheme={toggleTheme} />
        <EditorRoutes isDarkMode={isDarkMode} />
        <Footer />
      </div>
    </div>
  );
};

export default MainBody;
