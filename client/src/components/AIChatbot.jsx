import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiSparkles, HiX, HiPaperAirplane, HiDotsHorizontal, HiMicrophone, HiVolumeUp, HiVolumeOff } from 'react-icons/hi';
import API from '../api/axios';
import toast from 'react-hot-toast';

const AIChatbot = () => {
  const { id: eventId } = useParams();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [eventData, setEventData] = useState(null);
  const messagesEndRef = useRef(null);

  // Voice UI States
  const [isListening, setIsListening] = useState(false);
  const [speakEnabled, setSpeakEnabled] = useState(false);
  
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-IN'; // localized English / Hindi support

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => (prev ? prev + ' ' + transcript : transcript));
        setIsListening(false);
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error', event);
        setIsListening(false);
        toast.error('Voice input error. Try speaking closer to the mic.');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  // Fetch event details for context if inside an event page
  useEffect(() => {
    if (eventId) {
      const fetchEventContext = async () => {
        try {
          const res = await API.get(`/events/${eventId}`);
          setEventData(res.data);
          // Set initial greeting
          const title = res.data.title;
          const type = res.data.type;
          setMessages([
            {
              role: 'assistant',
              content: `Hi! I am your **HiNi AI** planner. 🌟 I've loaded the context for **"${title}"** (${type}).\n\nHow can I assist you with your timeline, budget breakdown, or checklist coordination today?`
            }
          ]);
        } catch {
          // If fetch fails or not authorized, start with general greeting
          setMessages([
            {
              role: 'assistant',
              content: "Hi! I am your **HiNi AI** planning assistant. 🌟\n\nHow can I help you plan your next event? Ask me about timelines, budget allocations, or managing vendor checklists!"
            }
          ]);
        }
      };
      fetchEventContext();
    } else {
      setMessages([
        {
          role: 'assistant',
          content: "Hi! I am your **HiNi AI** planning assistant. 🌟\n\nHow can I help you plan your next event? Ask me about timelines, budget allocations, or managing vendor checklists!"
        }
      ]);
    }
  }, [eventId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const speakText = (text) => {
    if (!synthRef.current) return;
    
    // Stop any ongoing speech
    synthRef.current.cancel();

    // Clean markdown before speaking
    const cleanText = text
      .replace(/[*_#`~[\]()]/g, '') // remove markdown symbols
      .replace(/⚠️|💡|🎉|🌟|✓|❌/g, ''); // remove emojis

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Select an English voice if available
    const voices = synthRef.current.getVoices();
    const engVoice = voices.find(v => v.lang.startsWith('en')) || voices[0];
    if (engVoice) utterance.voice = engVoice;

    synthRef.current.speak(utterance);
  };

  // Toggle voice output setting
  const toggleSpeakSetting = () => {
    const nextVal = !speakEnabled;
    setSpeakEnabled(nextVal);
    if (!nextVal && synthRef.current) {
      synthRef.current.cancel();
    } else if (nextVal && messages.length > 0) {
      // Speak last message
      const lastAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant');
      if (lastAssistantMessage) {
        speakText(lastAssistantMessage.content);
      }
    }
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast.error('Voice typing is not supported in this browser. Try Chrome/Safari.');
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  const handleSend = async (textToSend) => {
    const text = textToSend || input;
    if (!text.trim()) return;

    if (!textToSend) setInput('');

    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await API.post('/ai/chat', {
        messages: newMessages,
        eventId
      });
      setMessages([...newMessages, { role: 'assistant', content: res.data.content }]);
      
      // Auto-read response out loud if speakEnabled
      if (speakEnabled) {
        speakText(res.data.content);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to connect to AI assistant');
      setMessages([
        ...newMessages,
        { role: 'assistant', content: '❌ Sorry, I encountered an issue connecting to the planning server. Please check your network and try again.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Pre-configured chips based on event type
  const getSuggestionChips = () => {
    if (!eventData) {
      return [
        'How do I plan a budget?',
        'Standard timeline checklist',
        'Traditional Indian event tips'
      ];
    }
    const type = eventData.type;
    if (type === 'wedding') {
      return [
        'Draft a wedding timeline',
        'How should I allocate the budget?',
        'Sangeet and Priest checklists'
      ];
    }
    if (type === 'gruhapravesha') {
      return [
        'Gruhapravesha timeline checklist',
        'Puja item list needed',
        'Budget tracking tips'
      ];
    }
    return [
      `Plan a timeline for my ${type}`,
      'Show budget breakdown',
      'Manage check-ins & invites'
    ];
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Sparkle Button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 via-purple-500 to-accent-500 text-white flex items-center justify-center shadow-2xl hover:scale-110 active:scale-95 transition-transform"
        animate={isOpen ? { rotate: 90 } : { y: [0, -6, 0] }}
        transition={isOpen ? {} : { repeat: Infinity, duration: 4, ease: 'easeInOut' }}
        whileHover={{ boxShadow: '0 0 20px rgba(139, 92, 246, 0.6)' }}
        id="ai-chatbot-btn"
      >
        {isOpen ? <HiX className="w-7 h-7" /> : <HiSparkles className="w-7 h-7 animate-pulse" />}
      </motion.button>

      {/* Slide-out Chat Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute bottom-18 right-0 w-[90vw] sm:w-[400px] h-[550px] rounded-2xl glass-strong shadow-2xl border border-white/10 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-indigo-600/50 to-purple-600/50 p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center text-white">
                  <HiSparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-sm">HiNi Planning Assistant</h3>
                  <p className="text-xs text-indigo-200 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                    Powered by Claude AI
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-surface-400 hover:text-white transition-colors"
              >
                <HiX className="w-5 h-5" />
              </button>
            </div>

            {/* Chat Body / Messages */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-primary-600 to-indigo-600 text-white rounded-br-none shadow-md'
                        : 'bg-white/5 border border-white/5 text-surface-200 rounded-bl-none prose prose-invert prose-sm'
                    }`}
                  >
                    {/* Markdown rendering simulation (simple parser for bold, bullets, newlines) */}
                    <div className="whitespace-pre-line space-y-1">
                      {msg.content.split('\n').map((line, lIdx) => {
                        let content = line;
                        // Replace headers
                        if (content.startsWith('### ')) {
                          return <h4 key={lIdx} className="font-bold text-white text-sm mt-2 mb-1">{content.replace('### ', '')}</h4>;
                        }
                        if (content.startsWith('## ')) {
                          return <h3 key={lIdx} className="font-bold text-white text-base mt-3 mb-1">{content.replace('## ', '')}</h3>;
                        }
                        if (content.startsWith('* **') || content.startsWith('- **') || content.startsWith('1. **')) {
                          // Standardize points
                          const clean = content.replace(/^[*-\d.]\s+/, '');
                          const parts = clean.split('**');
                          return (
                            <div key={lIdx} className="pl-3 flex items-start gap-1">
                              <span className="text-indigo-400 mt-1">•</span>
                              <span>
                                {parts.map((p, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="text-white font-semibold">{p}</strong> : p)}
                              </span>
                            </div>
                          );
                        }
                        // Parse simple inline bold **
                        const boldParts = content.split('**');
                        if (boldParts.length > 1) {
                          return (
                            <p key={lIdx}>
                              {boldParts.map((part, pIdx) => pIdx % 2 === 1 ? <strong key={pIdx} className="text-white font-semibold">{part}</strong> : part)}
                            </p>
                          );
                        }
                        return <p key={lIdx}>{content}</p>;
                      })}
                    </div>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white/5 border border-white/5 text-surface-400 rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-2">
                    <HiDotsHorizontal className="w-6 h-6 animate-bounce text-indigo-400" />
                    <span className="text-xs">Thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggestions Drawer */}
            {messages.length <= 2 && !loading && (
              <div className="px-4 py-2 border-t border-white/5 bg-black/10 flex flex-wrap gap-2">
                {getSuggestionChips().map((chip, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(chip)}
                    className="text-xs bg-white/5 border border-white/10 hover:bg-indigo-500/20 hover:border-indigo-500/40 text-indigo-200 px-3 py-1.5 rounded-full transition-all duration-300"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* Audio Wave Visualization */}
            {isListening && (
              <div className="px-4 py-1.5 bg-red-500/10 border-t border-red-500/20 flex items-center justify-between animate-pulse">
                <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest">Listening... Speak now</span>
                <div className="flex items-center gap-0.5">
                  <span className="w-1 h-3 bg-red-400 rounded animate-bounce [animation-delay:0.1s]" />
                  <span className="w-1 h-4 bg-red-400 rounded animate-bounce [animation-delay:0.3s]" />
                  <span className="w-1 h-2.5 bg-red-400 rounded animate-bounce [animation-delay:0.5s]" />
                  <span className="w-1 h-4 bg-red-400 rounded animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1 h-3 bg-red-400 rounded animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}

            {/* Input Form */}
            <div className="p-3 border-t border-white/10 bg-black/20 flex items-center gap-2">
              <button
                onClick={toggleSpeakSetting}
                className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
                  speakEnabled
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-white/5 border-white/10 text-surface-400 hover:text-white'
                }`}
                title={speakEnabled ? "Mute Voice Responses" : "Enable Voice Responses"}
              >
                {speakEnabled ? <HiVolumeUp className="w-5 h-5 animate-pulse" /> : <HiVolumeOff className="w-5 h-5" />}
              </button>

              <div className="flex-1 relative flex items-center">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyPress}
                  placeholder="Ask about timelines, tasks, budget..."
                  rows={1}
                  className="w-full bg-surface-900/50 border border-white/10 rounded-xl pl-3 pr-10 py-2 text-sm text-white placeholder:text-surface-500 focus:outline-none focus:border-indigo-500 resize-none max-h-[80px]"
                  id="ai-chatbot-input"
                />
                <button
                  onClick={toggleListening}
                  className={`absolute right-2.5 p-1 rounded-lg transition-all ${
                    isListening
                      ? 'text-red-400 bg-red-500/10'
                      : 'text-surface-400 hover:text-white hover:bg-white/5'
                  }`}
                  title={isListening ? "Listening... Click to stop" : "Voice Input"}
                >
                  <HiMicrophone className={`w-4 h-4 ${isListening ? 'animate-bounce' : ''}`} />
                </button>
              </div>

              <button
                onClick={() => handleSend()}
                disabled={loading || !input.trim()}
                className="w-10 h-10 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 text-white flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                id="ai-chatbot-send"
              >
                <HiPaperAirplane className="w-5 h-5 rotate-90" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIChatbot;
