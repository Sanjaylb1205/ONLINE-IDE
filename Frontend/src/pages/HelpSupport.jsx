import { useState } from "react";
import { 
  FiSearch, FiArrowRight, FiFileText, FiCode, FiShare2, FiUploadCloud, 
  FiChevronRight, FiHeadphones, FiMail, FiAlertTriangle, FiChevronDown, FiChevronUp, FiX, FiSend
} from "react-icons/fi";
import { BsPuzzle, BsLightbulb, BsChatDots } from "react-icons/bs";
import { BiHelpCircle } from "react-icons/bi";
import { LOCAL_STORAGE_TOKEN_KEY } from "../utils/constants";

const allArticles = [
  { id: 1, category: "Quick Help", title: "Getting Started", desc: "Learn the basics of Online IDE", content: "Welcome to Online IDE! To get started, simply click on the 'New File' button in the sidebar. You can choose from over 20+ supported languages. Once your file is created, start typing your code. Our editor comes with built-in syntax highlighting and autocomplete." },
  { id: 2, category: "Quick Help", title: "Code Execution", desc: "Run and debug your code", content: "Running your code is easy. Just hit the 'Run' button (or use the shortcut Ctrl+Enter). The output will be displayed in the terminal window at the bottom. If there are errors, they will be highlighted with line numbers." },
  { id: 3, category: "Quick Help", title: "Share & Collaborate", desc: "Share code and collaborate", content: "You can share your code by clicking the 'Share' button in the top right corner. This generates a unique URL that you can send to anyone. Currently, real-time collaboration is a Pro feature." },
  { id: 4, category: "Quick Help", title: "File Management", desc: "Upload, save and manage files", content: "Your files are automatically saved to your account if you are logged in. You can also upload existing files from your computer by dragging and dropping them into the file explorer on the left." },
  { id: 5, category: "Quick Help", title: "Integrations", desc: "Connect with third-party tools", content: "Online IDE supports integrations with GitHub, GitLab, and Bitbucket. You can link these in your Settings > Integrations tab to push and pull code directly." },
  { id: 6, category: "Popular", title: "How to run your code?", desc: "Learn how to compile and run code in different languages", content: "Each language has its own runner environment. When you select a language, we automatically provision the correct compiler/interpreter. Click 'Run' to execute. Note that execution time is limited to 10 seconds for free users." },
  { id: 7, category: "Popular", title: "How to share your code?", desc: "Share your code with others using a link", content: "Click the Share button on the top right. A modal will appear giving you a link. Anyone with this link can view your code. If they want to edit it, they will need to fork it into their own workspace." },
  { id: 8, category: "Popular", title: "Supported languages", desc: "View the list of all supported programming languages", content: "We currently support: Python, JavaScript, TypeScript, Java, C, C++, C#, Go, Rust, Ruby, PHP, Swift, Kotlin, and many more. We update our language runtimes monthly." },
  { id: 9, category: "Popular", title: "Keyboard shortcuts", desc: "Boost your productivity with keyboard shortcuts", content: "Ctrl+S to save, Ctrl+Enter to run, Ctrl+/ to toggle comments, Ctrl+F to search, and F1 to open the command palette. You can customize these in Settings > Keybindings." },
  { id: 10, category: "Popular", title: "How to save and manage files?", desc: "Learn how to save, rename and delete your files", content: "Right-click any file in the sidebar to rename or delete it. Files are auto-saved by default, but you can manually save using Ctrl+S. Folders can be created using the 'New Folder' icon." },
];

const faqs = [
  { question: "Is Online IDE free to use?", answer: "Yes, our basic plan is completely free. We also offer a Pro plan for advanced features." },
  { question: "Do I need to create an account?", answer: "You can use the editor without an account, but creating an account allows you to save and sync your code across devices." },
  { question: "How secure is my code?", answer: "Your code is completely private by default. It's stored securely and only accessible to you unless you explicitly choose to share it." }
];

const HelpSupport = () => {
  const [openFaqIndex, setOpenFaqIndex] = useState(-1);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeModal, setActiveModal] = useState(null); // 'article', 'chat', 'issue', 'feature'
  const [selectedArticle, setSelectedArticle] = useState(null);
  
  // Chat state
  const [chatMessages, setChatMessages] = useState([
    { sender: 'bot', text: 'Hi there! How can I help you today? I am your AI support agent.' }
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isLoadingChat, setIsLoadingChat] = useState(false);

  const filteredArticles = allArticles.filter(a => 
    a.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    a.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const popularArticles = filteredArticles.filter(a => a.category === "Popular").slice(0, 5);

  const openArticle = (article) => {
    setSelectedArticle(article);
    setActiveModal('article');
  };

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    const textToSend = chatInput.trim();
    if (!textToSend || isLoadingChat) return;
    
    setChatMessages(prev => [...prev, { sender: 'user', text: textToSend }]);
    setChatInput("");
    setIsLoadingChat(true);

    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const response = await fetch(`http://localhost:5000/api/chat/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ 
           content: textToSend,
           provider: localStorage.getItem('ai_provider') || 'gemini'
        })
      });

      if (!response.ok) throw new Error("Network response was not ok");

      setChatMessages(prev => [...prev, { sender: 'bot', text: "" }]);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let streamedContent = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          streamedContent += chunk;
          
          setChatMessages(prev => {
            const copy = [...prev];
            copy[copy.length - 1] = { ...copy[copy.length - 1], text: streamedContent };
            return copy;
          });
        }
      }
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { sender: 'bot', text: "Error: Failed to connect to the AI Support Agent." }]);
    } finally {
      setIsLoadingChat(false);
    }
  };

  const submitForm = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.innerText = "Submitting...";
    btn.disabled = true;
    
    const title = e.target.querySelector('input[type="text"]').value;
    const details = e.target.querySelectorAll('textarea')[0].value;
    const stepsToReproduce = e.target.querySelectorAll('textarea')[1]?.value || '';

    try {
      const token = localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY);
      const response = await fetch(`http://localhost:5000/api/support/ticket`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ 
          type: activeModal === 'issue' ? 'issue' : 'feature',
          title, 
          details,
          stepsToReproduce
        })
      });

      if (!response.ok) throw new Error("Failed to submit");
      
      btn.innerText = "Success!";
      btn.classList.add("bg-green-600");
      setTimeout(() => {
        setActiveModal(null);
      }, 1000);
    } catch (err) {
      console.error(err);
      btn.innerText = "Error";
      btn.classList.add("bg-red-600");
      setTimeout(() => {
        btn.innerText = originalText;
        btn.classList.remove("bg-red-600");
        btn.disabled = false;
      }, 2000);
    }
  };

  return (
    <div className="flex-grow flex flex-col h-full bg-[#0a0f1c] text-white overflow-y-auto custom-scrollbar p-8 relative">
      
      {/* Header Section */}
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6 mb-10">
        <div className="flex-1 max-w-2xl">
          <h1 className="text-3xl font-bold mb-2">Help & Support</h1>
          <p className="text-gray-400 mb-6">We're here to help you 24/7</p>
          
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <FiSearch className="text-gray-500 text-lg" />
            </div>
            <input 
              type="text" 
              placeholder="Search for help articles..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#151b2d] border border-gray-800 focus:border-indigo-500 rounded-xl pl-11 pr-4 py-3.5 text-sm text-gray-200 outline-none transition-colors"
            />
          </div>
        </div>

        <div className="bg-[#151b2d] border border-gray-800 p-5 rounded-xl flex items-center space-x-5 w-full xl:w-auto xl:min-w-[320px]">
          <div className="w-12 h-12 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0">
            <BsChatDots className="text-xl" />
          </div>
          <div>
            <h3 className="font-semibold mb-1">Can't find what you need?</h3>
            <p className="text-xs text-gray-400 mb-3">Our support team is ready to assist you.</p>
            <button 
              onClick={() => setActiveModal('chat')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
            >
              <span>Contact Support</span>
              <FiArrowRight />
            </button>
          </div>
        </div>
      </div>

      {searchQuery && filteredArticles.length === 0 && (
        <div className="text-center py-10 text-gray-400">
          No articles found for "{searchQuery}"
        </div>
      )}

      {/* Quick Help Section - Only show if not searching or if items match */}
      {(!searchQuery || filteredArticles.some(a => a.category === "Quick Help")) && (
        <div className="mb-10">
          <h2 className="text-lg font-bold mb-4">Quick Help</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
            
            {allArticles.filter(a => a.category === "Quick Help" && (searchQuery === "" || a.title.toLowerCase().includes(searchQuery.toLowerCase()) || a.desc.toLowerCase().includes(searchQuery.toLowerCase()))).map(article => {
              const icons = [FiFileText, FiCode, FiShare2, FiUploadCloud, BsPuzzle];
              const Icon = icons[(article.id - 1) % icons.length];
              
              return (
                <div 
                  key={article.id}
                  onClick={() => openArticle(article)}
                  className="bg-[#151b2d] border border-gray-800 p-5 rounded-xl hover:border-gray-600 transition-colors cursor-pointer group flex flex-col justify-between min-h-[140px]"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-4">
                      <Icon className="text-xl" />
                    </div>
                    <h3 className="font-semibold text-sm mb-1">{article.title}</h3>
                    <p className="text-xs text-gray-500">{article.desc}</p>
                  </div>
                  <div className="flex justify-end mt-4">
                    <FiArrowRight className="text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mb-10">
        {/* Popular Articles */}
        <div className="xl:col-span-2">
          <h2 className="text-lg font-bold mb-4">Popular Articles</h2>
          <div className="bg-[#151b2d] border border-gray-800 rounded-xl overflow-hidden flex flex-col">
            
            {popularArticles.length > 0 ? popularArticles.map((article, idx, arr) => (
              <div 
                key={article.id} 
                onClick={() => openArticle(article)}
                className={`flex items-center justify-between p-4 hover:bg-white/5 cursor-pointer transition-colors ${idx !== arr.length - 1 ? 'border-b border-gray-800' : ''}`}
              >
                <div className="flex items-center space-x-4">
                  <div className="text-gray-400">
                    <FiFileText className="text-lg" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-gray-200">{article.title}</h4>
                    <p className="text-xs text-gray-500 mt-0.5">{article.desc}</p>
                  </div>
                </div>
                <FiChevronRight className="text-gray-500" />
              </div>
            )) : (
              <div className="p-4 text-sm text-gray-500 text-center">No popular articles match your search.</div>
            )}
            
            {!searchQuery && (
              <div className="p-4 flex justify-center border-t border-gray-800 mt-auto hover:bg-white/5 transition-colors cursor-pointer text-indigo-400 text-sm font-semibold space-x-2">
                <span>View All Articles</span>
                <FiArrowRight className="mt-0.5" />
              </div>
            )}
          </div>
        </div>

        {/* Contact Support */}
        <div className="xl:col-span-1">
          <h2 className="text-lg font-bold mb-4">Contact Support</h2>
          <div className="bg-[#151b2d] border border-gray-800 rounded-xl overflow-hidden flex flex-col">
            
            {/* Live Chat */}
            <div onClick={() => setActiveModal('chat')} className="flex items-center justify-between p-4 border-b border-gray-800 hover:bg-white/5 cursor-pointer transition-colors">
              <div className="flex items-start space-x-4">
                <div className="mt-1 text-indigo-400">
                  <FiHeadphones className="text-xl" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-gray-200 flex items-center justify-between">
                    <span>Live Chat</span>
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">Chat with our support team<br/>in real-time</p>
                </div>
              </div>
              <div className="flex flex-col items-end space-y-2">
                <FiArrowRight className="text-gray-500" />
                <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full font-semibold border border-green-500/30 flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 mr-1"></span>Available
                </span>
              </div>
            </div>

            {/* Email Support */}
            <a href="mailto:support@onlineide.com" className="flex items-center justify-between p-4 border-b border-gray-800 hover:bg-white/5 cursor-pointer transition-colors block">
              <div className="flex items-start space-x-4">
                <div className="mt-1 text-indigo-400">
                  <FiMail className="text-xl" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-gray-200">Email Support</h4>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">Send us an email and we'll<br/>get back to you<br/><span className="text-indigo-400">support@onlineide.com</span></p>
                </div>
              </div>
              <FiArrowRight className="text-gray-500" />
            </a>

            {/* Report an Issue */}
            <div onClick={() => setActiveModal('issue')} className="flex items-center justify-between p-4 border-b border-gray-800 hover:bg-white/5 cursor-pointer transition-colors">
              <div className="flex items-start space-x-4">
                <div className="mt-1 text-indigo-400">
                  <FiAlertTriangle className="text-xl" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-gray-200">Report an Issue</h4>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">Found a bug or facing an issue?<br/>Let us know</p>
                </div>
              </div>
              <FiArrowRight className="text-gray-500" />
            </div>

            {/* Feature Request */}
            <div onClick={() => setActiveModal('feature')} className="flex items-center justify-between p-4 hover:bg-white/5 cursor-pointer transition-colors">
              <div className="flex items-start space-x-4">
                <div className="mt-1 text-indigo-400">
                  <BsLightbulb className="text-xl" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-gray-200">Feature Request</h4>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">Have an idea to improve Online IDE?<br/>We'd love to hear it</p>
                </div>
              </div>
              <FiArrowRight className="text-gray-500" />
            </div>

          </div>
        </div>
      </div>

      {/* FAQs Section */}
      {!searchQuery && (
        <div>
          <h2 className="text-lg font-bold mb-4">Frequently Asked Questions</h2>
          <div className="bg-[#151b2d] border border-gray-800 rounded-xl overflow-hidden flex flex-col">
            {faqs.map((faq, index) => (
              <div key={index} className={`border-b border-gray-800 ${index === faqs.length - 1 ? 'border-b-0' : ''}`}>
                <button
                  className="w-full flex items-center justify-between p-4 text-left hover:bg-white/5 transition-colors focus:outline-none"
                  onClick={() => setOpenFaqIndex(openFaqIndex === index ? -1 : index)}
                >
                  <div className="flex items-center space-x-3">
                    <BiHelpCircle className="text-gray-500 text-lg" />
                    <span className="font-semibold text-sm text-gray-200">{faq.question}</span>
                  </div>
                  {openFaqIndex === index ? (
                    <FiChevronUp className="text-gray-500" />
                  ) : (
                    <FiChevronDown className="text-gray-500" />
                  )}
                </button>
                {openFaqIndex === index && (
                  <div className="px-11 pb-4 text-xs text-gray-500">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODALS */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#0a0f1c] border border-gray-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-[#151b2d]">
              <h3 className="font-bold text-lg">
                {activeModal === 'article' && selectedArticle?.title}
                {activeModal === 'chat' && "Live Chat Support"}
                {activeModal === 'issue' && "Report an Issue"}
                {activeModal === 'feature' && "Request a Feature"}
              </h3>
              <button onClick={() => setActiveModal(null)} className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors">
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Article Modal */}
            {activeModal === 'article' && selectedArticle && (
              <div className="p-6">
                <p className="text-indigo-400 text-sm font-semibold mb-2">{selectedArticle.category}</p>
                <p className="text-gray-300 leading-relaxed text-sm">
                  {selectedArticle.content}
                </p>
                <div className="mt-8 pt-4 border-t border-gray-800 flex justify-between items-center">
                  <span className="text-xs text-gray-500">Was this helpful?</span>
                  <div className="flex space-x-2">
                    <button className="px-3 py-1 bg-[#151b2d] hover:bg-gray-800 border border-gray-700 rounded text-xs transition-colors">Yes</button>
                    <button className="px-3 py-1 bg-[#151b2d] hover:bg-gray-800 border border-gray-700 rounded text-xs transition-colors">No</button>
                  </div>
                </div>
              </div>
            )}

            {/* Chat Modal */}
            {activeModal === 'chat' && (
              <div className="flex flex-col h-[400px]">
                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                  {chatMessages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-xl p-3 text-sm ${msg.sender === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-[#151b2d] border border-gray-700 text-gray-200 rounded-bl-none'}`}>
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleChatSubmit} className="p-4 border-t border-gray-800 bg-[#151b2d] flex space-x-2">
                  <input 
                    type="text" 
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    placeholder="Type a message..." 
                    className="flex-1 bg-[#0a0f1c] border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500"
                  />
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg transition-colors flex items-center justify-center">
                    <FiSend />
                  </button>
                </form>
              </div>
            )}

            {/* Issue / Feature Form Modal */}
            {(activeModal === 'issue' || activeModal === 'feature') && (
              <form onSubmit={submitForm} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Title</label>
                  <input required type="text" placeholder="Short description" className="w-full bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Details</label>
                  <textarea required rows={4} placeholder="Please provide more details..." className="w-full bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500 resize-none"></textarea>
                </div>
                {activeModal === 'issue' && (
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Steps to reproduce (optional)</label>
                    <textarea rows={2} className="w-full bg-[#151b2d] border border-gray-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-500 resize-none"></textarea>
                  </div>
                )}
                <div className="pt-2 flex justify-end">
                  <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-colors">
                    Submit
                  </button>
                </div>
              </form>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

export default HelpSupport;
