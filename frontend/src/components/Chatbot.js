import React, { useState, useRef, useEffect } from 'react';
import { IoClose, IoSend } from 'react-icons/io5';
import { FiMessageCircle } from 'react-icons/fi';
import axios from 'axios';

function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "Hi! I'm Eva, your shopping assistant. How can I help you today?", sender: 'bot' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setMessages(prev => [...prev, { text: userMessage, sender: 'user' }]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await axios.post('/api/chatbot/message', {
        message: userMessage
      });

      setMessages((prev) => [
        ...prev,
        {
          text: response.data.reply,
          sender: 'bot',
          sources: Array.isArray(response.data.sources) ? response.data.sources : [],
        },
      ]);
    } catch (error) {
      console.error('Chatbot error:', error);
      setMessages(prev => [...prev, { 
        text: "Sorry, I'm having trouble connecting. Please try again later.", 
        sender: 'bot' 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !isLoading) {
      sendMessage();
    }
  };

  // Add keyframe animation to document head
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes float {
        0% { transform: translateY(0px); }
        50% { transform: translateY(-8px); }
        100% { transform: translateY(0px); }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <>
      {/* Chat button */}
      <button
        className="chatbot-button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          backgroundColor: '#6f0004',
          color: 'white',
          border: 'none',
          cursor: 'pointer',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '28px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          animation: 'float 2s ease-in-out infinite',
        }}
      >
        {isOpen ? <IoClose /> : <FiMessageCircle />}
      </button>

      {/* Chat window */}
      {isOpen && (
        <div
          className="chatbot-window"
          style={{
            position: 'fixed',
            bottom: '90px',
            right: '20px',
            width: '350px',
            height: '500px',
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 1000,
            overflow: 'hidden',
            fontFamily: 'sans-serif',
          }}
        >
          <div
            className="chatbot-header"
            style={{
              backgroundColor: '#6f0004',
              color: 'white',
              padding: '12px 16px',
              fontWeight: 'bold',
              fontSize: '16px',
            }}
          >
            Eva - Shopping Assistant
          </div>

          <div
            className="chatbot-messages"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div
                  style={{
                    backgroundColor: msg.sender === 'user' ? '#6f0004' : '#f0f0f0',
                    color: msg.sender === 'user' ? 'white' : '#333',
                    padding: '8px 12px',
                    borderRadius: '16px',
                    fontSize: '14px',
                  }}
                >
                  {msg.text}
                </div>
                {msg.sender === 'bot' && Array.isArray(msg.sources) && msg.sources.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '4px',
                      fontSize: '10px',
                      color: '#666',
                    }}
                  >
                    <span>Sources:</span>
                    {msg.sources.slice(0, 4).map((source, sourceIdx) => (
                      <span
                        key={`${source.type}-${source.title || source.name}-${sourceIdx}`}
                        style={{
                          backgroundColor: '#efe7e6',
                          color: '#5c2f33',
                          padding: '2px 6px',
                          borderRadius: '999px',
                        }}
                      >
                        {source.title || source.name}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            {isLoading && (
              <div style={{ alignSelf: 'flex-start', color: '#999', fontSize: '12px' }}>
                Eva is typing...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div
            className="chatbot-input"
            style={{
              display: 'flex',
              padding: '12px',
              borderTop: '1px solid #eee',
              gap: '8px',
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything..."
              style={{
                flex: 1,
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '20px',
                outline: 'none',
              }}
            />
            <button
              onClick={sendMessage}
              disabled={isLoading || !input.trim()}
              style={{
                backgroundColor: '#6f0004',
                color: 'white',
                border: 'none',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <IoSend size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Chatbot;