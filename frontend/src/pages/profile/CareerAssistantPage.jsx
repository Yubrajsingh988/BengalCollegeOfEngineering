import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { getCareerAdvice } from '../../api/ai.api';
import { Bot, Send, User } from 'lucide-react';
import toast from 'react-hot-toast';

export default function CareerAssistantPage() {
  const [question, setQuestion] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { type: 'bot', text: 'Hi! I am your AI Career Assistant. Ask me anything about interviews, career paths, or skill building.' }
  ]);

  const askMut = useMutation({
    mutationFn: getCareerAdvice,
    onSuccess: (res) => {
      setChatHistory(prev => [
        ...prev, 
        { type: 'bot', text: res?.data?.answer || "I couldn't process that.", confidence: res?.confidence, source: res?.source }
      ]);
    },
    onError: (err) => {
      const isRateLimited = err?.status === 429;
      setChatHistory(prev => [
        ...prev, 
        { type: 'error', text: isRateLimited ? "AI requests thodi fast ho rahi hain, 1 minute baad try karein." : "Failed to get response." }
      ]);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    setChatHistory(prev => [...prev, { type: 'user', text: question }]);
    askMut.mutate(question);
    setQuestion('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col h-[75vh]">
        <div className="p-6 border-b border-slate-100 bg-indigo-50/50 flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Career Assistant</h2>
            <p className="text-xs font-bold text-slate-500">AI-powered guidance for your career</p>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
          {chatHistory.map((msg, idx) => (
            <div key={idx} className={`flex gap-4 ${msg.type === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${msg.type === 'user' ? 'bg-indigo-600 text-white' : msg.type === 'error' ? 'bg-red-100 text-red-600' : 'bg-indigo-100 text-indigo-600'}`}>
                {msg.type === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`max-w-[80%] rounded-2xl p-4 shadow-sm ${msg.type === 'user' ? 'bg-indigo-600 text-white rounded-tr-sm' : msg.type === 'error' ? 'bg-red-50 text-red-700 border border-red-100 rounded-tl-sm' : 'bg-white border border-slate-200 rounded-tl-sm'}`}>
                <p className="text-sm font-medium whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                {msg.confidence && (
                  <div className="mt-3 pt-3 border-t border-slate-100/50 flex flex-wrap items-center gap-2">
                    <span className="text-xs uppercase font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">Confidence: {msg.confidence}</span>
                    {msg.source === 'fallback' && <span className="text-xs uppercase font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 border border-amber-100">Safe Fallback</span>}
                  </div>
                )}
              </div>
            </div>
          ))}
          {askMut.isPending && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white border border-slate-200 shadow-sm rounded-2xl rounded-tl-sm p-4 flex gap-1.5 items-center">
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{animationDelay: '0.15s'}}></div>
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{animationDelay: '0.3s'}}></div>
              </div>
            </div>
          )}
        </div>
        
        <div className="p-4 bg-white border-t border-slate-100">
          <form onSubmit={handleSubmit} className="relative">
            <input 
              value={question}
              onChange={e => setQuestion(e.target.value)}
              disabled={askMut.isPending}
              placeholder="Ask for resume tips, interview prep, or career advice..."
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-3.5 pl-5 pr-14 text-sm font-medium focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-60 transition-shadow"
            />
            <button 
              type="submit"
              disabled={askMut.isPending || !question.trim()}
              className="absolute right-2 top-1.5 p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:hover:bg-indigo-600 shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="text-center mt-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">AI responses may occasionally be inaccurate. Generated based on your profile context.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
