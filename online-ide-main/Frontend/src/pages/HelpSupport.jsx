import { useState } from "react";
import { FiHelpCircle, FiMail, FiMessageSquare, FiBookOpen, FiChevronDown, FiChevronUp } from "react-icons/fi";
import { BsTools } from "react-icons/bs";

const faqs = [
  {
    question: "How do I save my code?",
    answer: "You can turn on 'Auto Save' in the Settings page, or manually save your files by clicking the Save button in the editor toolbar. Saved files will appear in the 'My Codes' section."
  },
  {
    question: "What programming languages are supported?",
    answer: "We currently support over 20 programming languages including Python, JavaScript, C++, Java, Rust, Go, SQL, Swift, and more. You can find the full list on the Dashboard."
  },
  {
    question: "How does the AI Assistant work?",
    answer: "The AI Assistant is powered by Google's Gemini models. You can ask it to generate code, explain complex concepts, or debug your errors. Simply type your question in the AI Assistant chat interface."
  },
  {
    question: "Can I share my code with others?",
    answer: "Yes! Once you've written your code, click the 'Share' button to generate a unique link. Anyone with this link will be able to view and run your code."
  }
];

const HelpSupport = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  return (
    <div className="flex-grow flex flex-col h-[calc(100vh-100px)] max-w-5xl mx-auto p-4 w-full relative z-10 overflow-y-auto custom-scrollbar">
      {/* Background Blur */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-[100px] -z-10 pointer-events-none"></div>

      <div className="mb-8 px-4">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center space-x-3">
          <FiHelpCircle className="text-indigo-500" />
          <span>Help & Support</span>
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Find answers, get support, and learn how to use the Online IDE.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 px-4">
        
        {/* Left Column - FAQs & Docs */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* FAQs Section */}
          <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-3xl p-6 border border-gray-200 dark:border-white/5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-6 flex items-center">
              <FiMessageSquare className="mr-2 text-blue-500" /> Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <div 
                  key={index} 
                  className="border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden bg-gray-50 dark:bg-black/20"
                >
                  <button
                    className="w-full flex items-center justify-between p-4 text-left focus:outline-none"
                    onClick={() => setOpenFaqIndex(openFaqIndex === index ? -1 : index)}
                  >
                    <span className="font-medium text-gray-800 dark:text-gray-200">{faq.question}</span>
                    {openFaqIndex === index ? (
                      <FiChevronUp className="text-indigo-500 flex-shrink-0" />
                    ) : (
                      <FiChevronDown className="text-gray-400 flex-shrink-0" />
                    )}
                  </button>
                  {openFaqIndex === index && (
                    <div className="px-4 pb-4 text-sm text-gray-600 dark:text-gray-400 border-t border-gray-200 dark:border-white/5 pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Resources */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-3xl p-5 border border-gray-200 dark:border-white/5 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors cursor-pointer group">
              <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-500/20 flex items-center justify-center text-purple-500 mb-4 group-hover:scale-110 transition-transform">
                <FiBookOpen className="text-xl" />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white">Documentation</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Detailed guides and API references</p>
            </div>
            
            <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-3xl p-5 border border-gray-200 dark:border-white/5 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-500/50 transition-colors cursor-pointer group">
              <div className="w-10 h-10 rounded-xl bg-green-100 dark:bg-green-500/20 flex items-center justify-center text-green-500 mb-4 group-hover:scale-110 transition-transform">
                <BsTools className="text-xl" />
              </div>
              <h3 className="font-bold text-gray-900 dark:text-white">System Status</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">All systems operational</p>
            </div>
          </div>
        </div>

        {/* Right Column - Contact Form */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white/60 dark:bg-[#1a1f33]/60 backdrop-blur-md rounded-3xl p-6 border border-gray-200 dark:border-white/5 shadow-sm sticky top-4">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-white mb-2 flex items-center">
              <FiMail className="mr-2 text-indigo-500" /> Contact Support
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Need more help? Send us a message and we'll get back to you shortly.</p>
            
            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); alert("Support request submitted!"); }}>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Subject</label>
                <input 
                  type="text" 
                  placeholder="How can we help?" 
                  className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Message</label>
                <textarea 
                  rows="4" 
                  placeholder="Describe your issue in detail..." 
                  className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  required
                ></textarea>
              </div>
              <button 
                type="submit"
                className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 transition-colors rounded-xl text-sm font-semibold text-white shadow-sm"
              >
                Send Message
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpSupport;
