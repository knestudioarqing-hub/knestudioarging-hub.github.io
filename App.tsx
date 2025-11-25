import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Image as ImageIcon, Sparkles, Trash2, X } from 'lucide-react';
import { ChatMessage } from './types';
import { streamGeminiResponse } from './services/geminiService';
import { fileToGenerativePart } from './utils/imageUtils';
import { MessageBubble } from './components/MessageBubble';

const App: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle Image Selection
  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        alert("Image too large. Please select an image under 5MB.");
        return;
      }
      setSelectedImage(file);
      
      // Create a preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Handle Message Submission
  const handleSubmit = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();

    if ((!inputText.trim() && !selectedImage) || isProcessing) return;

    setIsProcessing(true);

    let base64Image: string | undefined = undefined;
    if (selectedImage) {
      try {
        base64Image = await fileToGenerativePart(selectedImage);
      } catch (err) {
        console.error("Error processing image", err);
        setIsProcessing(false);
        return;
      }
    }

    // 1. Create User Message
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputText,
      image: base64Image,
    };

    // 2. Create Placeholder Bot Message
    const botMsgId = (Date.now() + 1).toString();
    const botMsgPlaceholder: ChatMessage = {
      id: botMsgId,
      role: 'model',
      content: '',
      isStreaming: true,
    };

    // Update state synchronously
    const newHistory = [...messages, userMsg];
    setMessages([...newHistory, botMsgPlaceholder]);
    setInputText('');
    clearImage();

    try {
      // 3. Call API and Stream
      const stream = streamGeminiResponse(messages, userMsg.content, userMsg.image);
      let fullContent = '';

      for await (const chunk of stream) {
        fullContent += chunk;
        setMessages(prev => 
          prev.map(msg => 
            msg.id === botMsgId 
              ? { ...msg, content: fullContent } 
              : msg
          )
        );
      }

      // Finish streaming
      setMessages(prev => 
        prev.map(msg => 
          msg.id === botMsgId 
            ? { ...msg, isStreaming: false } 
            : msg
        )
      );

    } catch (error) {
      console.error("Failed to generate response", error);
      setMessages(prev => 
        prev.map(msg => 
          msg.id === botMsgId 
            ? { ...msg, content: "Sorry, I encountered an error. Please try again.", isStreaming: false } 
            : msg
        )
      );
    } finally {
      setIsProcessing(false);
    }
  }, [inputText, selectedImage, isProcessing, messages]);

  // Allow 'Enter' key to submit (Shift+Enter for new line)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleClearChat = () => {
      setMessages([]);
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-br from-blue-500 to-emerald-500 p-2 rounded-lg text-white">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">FlashGem</h1>
            <p className="text-xs text-gray-500 font-medium">Powered by Gemini 2.5 Flash</p>
          </div>
        </div>
        {messages.length > 0 && (
            <button 
                onClick={handleClearChat}
                className="text-gray-400 hover:text-red-500 transition-colors p-2"
                title="Clear Chat"
            >
                <Trash2 size={18} />
            </button>
        )}
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 md:p-6 scroll-smooth">
        <div className="max-w-3xl mx-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center opacity-0 animate-fadeIn" style={{animationFillMode: 'forwards', animationName: 'fadeIn', animationDuration: '0.5s'}}>
               <div className="bg-blue-50 p-6 rounded-full mb-6">
                 <Sparkles size={48} className="text-blue-400" />
               </div>
               <h2 className="text-2xl font-bold text-gray-800 mb-2">How can I help you today?</h2>
               <p className="text-gray-500 max-w-md">
                 I'm a fast AI assistant. Ask me questions, help with code, or upload an image for analysis.
               </p>
               
               <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md">
                   <button onClick={() => setInputText("What are the 3 main principles of React?")} className="p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-600 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                       ⚛️ React principles
                   </button>
                   <button onClick={() => setInputText("Explain quantum computing like I'm 5")} className="p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-600 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                       🧠 Explain simple
                   </button>
                   <button onClick={() => setInputText("Write a python script to parse a CSV")} className="p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-600 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                       🐍 Python script
                   </button>
                    <button onClick={() => setInputText("Give me a healthy dinner recipe")} className="p-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-600 hover:border-blue-400 hover:bg-blue-50 transition-all text-left">
                       🥗 Dinner idea
                   </button>
               </div>
            </div>
          ) : (
            messages.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <footer className="bg-white border-t border-gray-200 p-4">
        <div className="max-w-3xl mx-auto w-full">
            
            {/* Image Preview */}
            {imagePreview && (
                <div className="mb-3 relative inline-block">
                    <img src={imagePreview} alt="Preview" className="h-20 rounded-lg border border-gray-300 shadow-sm" />
                    <button 
                        onClick={clearImage}
                        className="absolute -top-2 -right-2 bg-gray-800 text-white rounded-full p-1 shadow-md hover:bg-gray-900"
                    >
                        <X size={12} />
                    </button>
                </div>
            )}

          <div className="flex items-end gap-2 bg-gray-50 border border-gray-300 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all shadow-sm">
            <input 
                type="file" 
                ref={fileInputRef}
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
            />
            
            <button 
                onClick={() => fileInputRef.current?.click()}
                className={`p-2 rounded-full mb-1 transition-colors ${selectedImage ? 'text-blue-600 bg-blue-100' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-200'}`}
                title="Upload image"
            >
                <ImageIcon size={20} />
            </button>

            <textarea
              className="flex-1 bg-transparent border-none resize-none focus:ring-0 py-3 px-2 max-h-32 text-gray-800 placeholder-gray-400 text-sm md:text-base"
              rows={1}
              placeholder="Message FlashGem..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isProcessing}
            />

            <button
              onClick={() => handleSubmit()}
              disabled={(!inputText.trim() && !selectedImage) || isProcessing}
              className={`p-2 rounded-xl mb-1 transition-all ${
                 (!inputText.trim() && !selectedImage) || isProcessing
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'
              }`}
            >
              <Send size={20} className={isProcessing ? 'opacity-0' : 'opacity-100'} />
              {isProcessing && (
                  <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  </div>
              )}
            </button>
          </div>
          <div className="text-center mt-2">
            <p className="text-[10px] text-gray-400">FlashGem can make mistakes. Verify important information.</p>
          </div>
        </div>
      </footer>

      {/* Keyframes for simple animations */}
      <style>{`
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default App;
