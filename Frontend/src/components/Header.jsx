import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FaSpinner, FaBarsStaggered } from "react-icons/fa6";
import { SiIfixit } from "react-icons/si";
import { RxMoon, RxSun } from "react-icons/rx";
import { getSwal } from "../utils/swal";
import "sweetalert2/src/sweetalert2.scss";
import {
  SESSION_STORAGE_SHARELINKS_KEY,
  SESSION_STORAGE_FETCH_STATUS_KEY,
  LOCAL_STORAGE_TOKEN_KEY,
  LOCAL_STORAGE_USERNAME_KEY,
  LOCAL_STORAGE_LOGIN_KEY,
  LOCAL_STORAGE_THEME_KEY,
  LOCAL_STORAGE_GOOGLE_USER,
  BACKEND_API_URL,
} from "../utils/constants";

const Header = ({ isDarkMode, toggleTheme }) => {
  const [username, setUsername] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  const baseUrl = window.location.origin;

  const fetchNotifications = async (token) => {
    try {
      const response = await fetch(`${BACKEND_API_URL}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        setNotifications(await response.json());
      }
    } catch (e) {
      console.error("Failed to fetch notifications", e);
    }
  };

  const markAsRead = async (id) => {
    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
    await fetch(`${BACKEND_API_URL}/api/notifications/${id}/read`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` }
    });
    fetchNotifications(token);
  };

  const clearAuthState = () => {
    localStorage.removeItem(LOCAL_STORAGE_TOKEN_KEY);
    localStorage.removeItem(LOCAL_STORAGE_USERNAME_KEY);
    localStorage.removeItem(LOCAL_STORAGE_LOGIN_KEY);
    localStorage.removeItem(LOCAL_STORAGE_GOOGLE_USER);
    sessionStorage.removeItem(SESSION_STORAGE_SHARELINKS_KEY);
    sessionStorage.removeItem(SESSION_STORAGE_FETCH_STATUS_KEY);
  };

  useEffect(() => {
    const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
    const storedUsername = localStorage.getItem(LOCAL_STORAGE_USERNAME_KEY);
    const login = localStorage.getItem(LOCAL_STORAGE_LOGIN_KEY);

    if (token && storedUsername && login === "true") {
      fetchUserData(token, storedUsername);
    } else {
      clearAuthState();
      setIsLoggedIn(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleStorageChange = (event) => {
      if (event.key === LOCAL_STORAGE_GOOGLE_USER) {
        clearAuthState();
        setIsLoggedIn(false);
        setUsername("");
        location.reload();
      }
    };

    const timerId = setTimeout(() => {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      if (!token && !isLoggedIn) return;
      window.addEventListener("storage", handleStorageChange);
    }, 2000);

    return () => {
      clearTimeout(timerId);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [isLoggedIn]);

  useEffect(() => {
    (() => {
      const savedTheme = localStorage.getItem(LOCAL_STORAGE_THEME_KEY);
      const isDarkMode = savedTheme === "dark";
      document.documentElement.classList.toggle("dark", isDarkMode);

      const validKeys = [
        LOCAL_STORAGE_THEME_KEY,
        LOCAL_STORAGE_TOKEN_KEY,
        LOCAL_STORAGE_USERNAME_KEY,
        LOCAL_STORAGE_LOGIN_KEY,
      ];

      window.addEventListener("storage", (event) => {
        if (validKeys.includes(event.key)) {
          location.reload();
        }
      });
    })();
  }, []);

  const fetchUserData = async (token, storedUsername) => {
    try {
      const response = await fetch(`${BACKEND_API_URL}/api/protected`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.username) {
        if (data.username !== storedUsername) {
          clearAuthState();
          setIsLoggedIn(false);
          setUsername("");
          location.reload();
          return;
        }

        setUsername(data.username);
        setIsLoggedIn(true);
        fetchNotifications(token);
      } else {
        clearAuthState();
        setIsLoggedIn(false);
        setUsername("");
        location.reload();
      }
    } catch (error) {
      console.error("Failed to fetch user data:", error);
      clearAuthState();
      setIsLoggedIn(false);
      setUsername("");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const Swal = await getSwal();

    Swal.fire({
      title: "Are you sure?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, log me out!",
      cancelButtonText: "No, cancel!",
      confirmButtonColor: "#da4242",
      reverseButtons: true,
      allowOutsideClick: false,
    }).then((result) => {
      if (result.isConfirmed) {
        clearAuthState();
        setIsLoggedIn(false);
        setUsername("");
        location.reload();
      }
    });
  };

  const formatUsername = (username) => {
    if (username.length > 15) {
      return `${username.slice(0, 5)}...${username.slice(-5)}`;
    }
    return username;
  };

  useEffect(() => {
    if (isLoading) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
  }, [isLoading]);

  return (
    <>
      {isLoading && (
        <div className="fixed inset-0 bg-opacity-50 bg-transparent backdrop-blur-[2px] dark:bg-opacity-70 flex justify-center items-center z-50 overflow-hidden">
          <div className="flex items-center space-x-3 bg-white p-4 rounded-lg shadow-lg dark:bg-gray-800 dark:text-white">
            <FaSpinner className="text-4xl text-gray-700 dark:text-gray-300 animate-spin" />
            <span className="text-lg font-semibold text-gray-700 dark:text-gray-300">
              Loading...
            </span>
          </div>
        </div>
      )}

      <header className="w-full pt-4 px-6 relative z-50 flex justify-end items-center">
        <div className="flex items-center space-x-4">
          
          {/* Theme Toggle Pill */}
          <button
            onClick={toggleTheme}
            className="flex items-center space-x-2 bg-white dark:bg-[#001124] border border-gray-200 dark:border-white/5 rounded-full px-3 py-1.5 cursor-pointer hover:bg-gray-100 dark:hover:bg-white/5 transition-colors shadow-sm"
          >
            <RxSun className={`text-sm ${!isDarkMode ? 'text-gray-900' : 'text-gray-500'}`} />
            <div className={`w-2 h-2 rounded-full ${isDarkMode ? 'bg-blue-400' : 'bg-gray-900'}`}></div>
            <RxMoon className={`text-sm ${isDarkMode ? 'text-white' : 'text-gray-500'}`} />
          </button>

          {/* Notifications Bell */}
          <div className="relative">
            <button 
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 rounded-full bg-white dark:bg-[#001124] border border-gray-200 dark:border-white/5 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors shadow-sm text-gray-600 dark:text-gray-400">
              <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" height="1.2em" width="1.2em" xmlns="http://www.w3.org/2000/svg"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
              {notifications.some(n => !n.read) && (
                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 border-2 border-white dark:border-[#1a1f33] rounded-full"></span>
              )}
            </button>
            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden border border-gray-200 dark:border-gray-700 z-50">
                <div className="p-3 border-b border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-200">Notifications</div>
                <div className="max-h-64 overflow-y-auto custom-scrollbar">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-sm text-gray-500">No new notifications</div>
                  ) : (
                    notifications.map(n => (
                      <div key={n._id} onClick={() => !n.read && markAsRead(n._id)} className={`p-3 text-sm border-b border-gray-100 dark:border-gray-700 cursor-pointer ${n.read ? 'opacity-60' : 'bg-blue-50 dark:bg-blue-900/20'}`}>
                        <div className="font-semibold text-gray-800 dark:text-gray-200">{n.title}</div>
                        <div className="text-gray-600 dark:text-gray-400 mt-1">{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Auth Pill */}
          <div className="hidden md:flex items-center space-x-3 bg-white dark:bg-[#001124] rounded-full px-1 py-1 pr-4 border border-gray-200 dark:border-white/5 shadow-sm">
            {isLoggedIn ? (
              <>
                <Link
                  to={`${baseUrl}/account/${username}`}
                  className="flex items-center space-x-2"
                  title={username.trim()}
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
                    {username ? username.charAt(0).toUpperCase() : 'G'}
                  </div>
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-blue-500 transition-colors">
                    {formatUsername(username)}
                  </span>
                </Link>
                <span className="text-gray-300 dark:text-gray-600">|</span>
                <button
                  onClick={handleLogout}
                  className="text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                  disabled={isLoading}
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="pl-3 flex items-center space-x-2">
                <Link
                  to={`${baseUrl}/login`}
                  className="text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-blue-500 transition-colors"
                >
                  Login
                </Link>
                <span className="text-gray-300 dark:text-gray-600">|</span>
                <Link
                  to={`${baseUrl}/register`}
                  className="text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-blue-500 transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="text-xl focus:outline-none p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 transition-colors md:hidden text-gray-700 dark:text-white"
          >
            {!isDropdownOpen ? (
              <FaBarsStaggered />
            ) : (
              <SiIfixit />
            )}
          </button>
        </div>

        {/* Mobile Nav */}
        <nav className="md:hidden">
          {isDropdownOpen && (
            <div className="absolute left-4 right-4 top-20 bg-[#1a1f33]/95 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl flex flex-col space-y-4">
              {isLoggedIn ? (
                <>
                  <Link
                    to="/"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Home
                  </Link>
                  <Link
                    to="/my-codes"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    My Codes
                  </Link>
                  <Link
                    to="/files"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Files
                  </Link>
                  <Link
                    to="/ai-assistant"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    AI Assistant
                  </Link>
                  <Link
                    to="/settings"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Settings
                  </Link>
                  <Link
                    to="/help"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Help & Support
                  </Link>
                  <hr className="border-white/10" />
                  <Link
                    to={`${baseUrl}/account/${username}`}
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    {formatUsername(username)}'s Account
                  </Link>

                  <button
                    onClick={() => {
                      handleLogout();
                      setIsDropdownOpen(false);
                    }}
                    className="block text-lg text-center text-white hover:text-blue-300 w-full"
                    disabled={isLoading}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Home
                  </Link>
                  <Link
                    to="/my-codes"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    My Codes
                  </Link>
                  <Link
                    to="/files"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Files
                  </Link>
                  <Link
                    to="/ai-assistant"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    AI Assistant
                  </Link>
                  <Link
                    to="/settings"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Settings
                  </Link>
                  <Link
                    to="/help"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Help & Support
                  </Link>
                  <hr className="border-white/10" />
                  <Link
                    to="/login"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="block text-lg text-center text-white hover:text-blue-300"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          )}
        </nav>
      </header>
    </>
  );
};

export default Header;
