import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { AgentConfiguration, ChatMessage } from '../types';
import { generateAgentAdvice } from '../services/geminiService';
import { Button, Badge } from '../components/ui';

interface AgentChatProps {
  config: AgentConfiguration;
}

const QUICK_PROMPTS = [
  "Suggest an optimal maintenance window based on my services",
  "How should I configure health checks for Docker containers?",
  "Review my current security and auto-remediation rules",
  "Provide a sample YAML configuration for PostgreSQL",
];

export const AgentChat: React.FC<AgentChatProps> = ({ config }) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'model',
      text: "Hello! I am Sentinel, your autonomous DevOps & SRE assistant. I am aware of your current server configuration, monitored services, and maintenance windows. How can I help optimize your infrastructure today?",
      timestamp: new Date(),
    },
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      role: 'user',
      text: textToSend,
      timestamp: new Date(),
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput('');
    setLoading(true);

    const advice = await generateAgentAdvice(textToSend, newHistory, config);

    const aiMsg: ChatMessage = {
      role: 'model',
      text: advice,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, aiMsg]);
    setLoading(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] bg-gray-800 rounded-xl border border-gray-700 overflow-hidden shadow-xl">
      {/* Header */}
      <div className="bg-gray-900/80 p-4 border-b border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600/20 text-blue-400 rounded-lg">
            <Bot size={22} />
          </div>
          <div>
            <h3 className="font-bold text-white flex items-center gap-2">
              Sentinel Assistant
              <Badge variant="outline" size="sm">Gemini 2.5 Flash</Badge>
            </h3>
            <p className="text-xs text-gray-400">Context-aware DevOps & Infrastructure Advisor</p>
          </div>
        </div>
        <Badge variant="outline" size="sm">Services: {config.services.length}</Badge>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'model' && (
              <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0 mt-1">
                <Bot size={16} className="text-blue-400" />
              </div>
            )}
            <div
              className={`max-w-[85%] p-4 rounded-xl text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-none shadow-md'
                  : 'bg-gray-900/80 text-gray-200 border border-gray-700 rounded-bl-none shadow'
              }`}
            >
              <div className="whitespace-pre-wrap font-sans">{msg.text}</div>
              <div className="text-[10px] text-right mt-1 opacity-60">
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-gray-700 border border-gray-600 flex items-center justify-center flex-shrink-0 mt-1">
                <User size={16} className="text-gray-300" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex gap-3 items-center">
            <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/30 flex items-center justify-center flex-shrink-0">
              <Bot size={16} className="text-blue-400" />
            </div>
            <div className="bg-gray-900/80 p-3 rounded-xl border border-gray-700 text-sm text-gray-400 flex items-center gap-2">
              <Loader2 className="animate-spin text-blue-400" size={16} />
              <span>Analyzing infrastructure context with Gemini...</span>
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      <div className="px-4 py-2 bg-gray-900/40 border-t border-gray-700/60 overflow-x-auto flex gap-2">
        {QUICK_PROMPTS.map((qp, i) => (
          <Button
            key={i}
            variant="ghost"
            size="sm"
            icon={<Sparkles size={12} className="text-blue-400" />}
            onClick={() => sendMessage(qp)}
            disabled={loading}
          >
            {qp}
          </Button>
        ))}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-gray-900 border-t border-gray-700">
        <div className="flex gap-2 relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Ask Sentinel about server maintenance, security policies, or YAML configurations..."
            className="w-full bg-gray-800 border border-gray-600 rounded-lg pl-4 pr-12 py-3 text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none transition"
          />
          <Button
            variant="primary"
            size="sm"
            icon={<Send size={18} />}
            onClick={() => sendMessage(input)}
            disabled={loading || !input.trim()}
            className="absolute right-2 top-2"
            aria-label="Send Message"
          />
        </div>
      </div>
    </div>
  );
};