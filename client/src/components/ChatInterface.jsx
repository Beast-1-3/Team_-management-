import React, { useState, useEffect, useRef } from 'react';
import { Send, MessageCircle } from 'lucide-react';

export default function ChatInterface({
  messages: initialMessages,
  setMessages,
  isTyping,
  setIsTyping,
  currentUser,
  team,
  tasks,
}) {
  const [inputText, setInputText] = useState('');
  const [linkedTask, setLinkedTask] = useState('General');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [initialMessages, isTyping]);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;

    const newMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: inputText,
      timestamp: new Date(),
      linkedTask: linkedTask !== 'General' ? linkedTask : null,
    };

    setMessages((prev) => [...prev, newMessage]);
    setInputText('');

    // Simulate bot typing and response
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const botResponse = {
        id: `msg-${Date.now()}-bot`,
        sender: 'bot',
        text: generateBotResponse(inputText, currentUser),
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botResponse]);
    }, 1500);
  };

  const generateBotResponse = (userText, user) => {
    const responses = [
      `Thanks for the update! I've noted this and updated the board accordingly.`,
      `Got it, ${user?.name.split(' ')[0]}. I'm here to help unblock you whenever you need it.`,
      `That sounds good. Keep me posted on your progress, and let me know if anything gets in your way.`,
      `I appreciate the transparency. I'm tracking this and will make sure the team knows what you need.`,
      `Understood. You've got this! Let me know if I can help clear any obstacles.`,
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  };

  return (
    <div className="flex flex-col h-full bg-[#EEF1F4]">
      {/* Header */}
      <div className="bg-white border-b border-[#DCE1E6] px-8 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-[#E4EFEC] flex items-center justify-center">
            <MessageCircle className="h-5 w-5 text-[#2F6F66]" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#1B2430]">Check in with Atlas</h1>
            <p className="text-sm text-[#5B6573]">Empathetic, supportive project manager bot</p>
          </div>
        </div>
      </div>

      {/* Messages area - scrollable independently */}
      <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4">
        {initialMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.sender === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-xs px-4 py-3 rounded-2xl ${
                msg.sender === 'user'
                  ? 'bg-[#2F6F66] text-white rounded-br-none'
                  : 'bg-white border border-[#DCE1E6] text-[#1B2430] rounded-bl-none shadow-sm'
              }`}
            >
              <p className="text-sm leading-relaxed break-words">{msg.text}</p>
              <p
                className={`text-xs mt-2 ${
                  msg.sender === 'user'
                    ? 'text-[#E4EFEC]'
                    : 'text-[#5B6573]'
                }`}
              >
                <span className="mono">{msg.timestamp.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}</span>
              </p>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white border border-[#DCE1E6] text-[#1B2430] px-4 py-3 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2">
              <span className="typing-dot"></span>
              <span className="typing-dot"></span>
              <span className="typing-dot"></span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="bg-white border-t border-[#DCE1E6] px-8 py-6 space-y-4">
        {/* Task link dropdown */}
        <div>
          <label className="text-xs font-semibold text-[#5B6573] uppercase tracking-wide block mb-2">
            Link to task (optional)
          </label>
          <select
            value={linkedTask}
            onChange={(e) => setLinkedTask(e.target.value)}
            className="w-full atlas-input"
          >
            <option value="General">General check-in</option>
            {tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
          </select>
        </div>

        {/* Message input */}
        <div className="flex gap-3">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Share your progress, blockers, or questions..."
            className="flex-1 atlas-input"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputText.trim()}
            className="atlas-btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-[#5B6573]">Press Enter to send or click the button</p>
      </div>
    </div>
  );
}
