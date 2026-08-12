import { BsTools } from "react-icons/bs";

const PlaceholderPage = ({ title, description }) => {
  return (
    <div className="flex-grow flex flex-col items-center justify-center p-6 relative z-10 min-h-[70vh]">
      {/* Background Gradients */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-purple-500/10 dark:bg-purple-500/5 rounded-full blur-[100px] -z-10 pointer-events-none"></div>
      
      <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md p-10 rounded-3xl border border-gray-200 dark:border-white/5 flex flex-col items-center max-w-lg text-center shadow-lg w-full">
        <div className="w-20 h-20 rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-500 mb-6">
          <BsTools className="text-4xl" />
        </div>
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-3 tracking-wide">
          {title}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-base leading-relaxed">
          {description || "We're working hard to bring this feature to life. Check back soon for exciting updates!"}
        </p>
        <button 
          onClick={() => window.history.back()}
          className="mt-8 px-6 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold rounded-xl transition-colors shadow-sm"
        >
          Go Back
        </button>
      </div>
    </div>
  );
};

export default PlaceholderPage;
