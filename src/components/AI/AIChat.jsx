import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Cpu, Send, RotateCcw, Copy, Check } from 'lucide-react';
import './AIChat.css';
import { getArivuAIResponse } from './arivuModel';

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }, [text]);
  return (
    <button
      onClick={handleCopy}
      title={copied ? 'Copied!' : 'Copy code'}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: copied ? 'var(--accent-primary)' : 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        gap: '3px',
        fontSize: '10px',
        padding: '2px 4px',
        borderRadius: '4px',
        transition: 'color 0.2s ease'
      }}
    >
      {copied ? <Check size={11} /> : <Copy size={11} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

function parseOutput(text) {
  const fenced = /```(\w*)\n?([\s\S]*?)```/g;
  const parts = [];
  let last = 0, match;

  while ((match = fenced.exec(text)) !== null) {
    if (match.index > last) {
      parts.push({ type: 'text', content: text.slice(last, match.index) });
    }
    parts.push({ type: 'code', language: match[1] || 'tamil', content: match[2].trim() });
    last = match.index + match[0].length;
  }
  if (last < text.length) {
    const remaining = text.slice(last);
    parts.push({ type: 'text', content: remaining });
  }
  return parts.length ? parts : [{ type: 'text', content: text }];
}

export default function AIChat({ activeFileCode, fileName }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'ai',
      text: 'Welcome to Arivu. I am your specialized AI engine for MyLang. Ask me to generate structs, explain compiler AST, or optimize functions.',
      codeSnippet: null
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend) => {
    const query = textToSend || inputText;
    if (!query.trim() || isLoading) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: query
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setIsLoading(true);

    try {
      const response = await getArivuAIResponse(query);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: response.output
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'ai',
          text: 'மன்னிக்கவும், தகவல் பெறுவதில் பிழை ஏற்பட்டது. மீண்டும் சில நொடிகளில் முயலவும்.'
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <aside className="ai-chat-container">
      <div className="ai-chat-header">
        <div className="ai-header-title">
          <Cpu size={16} className="ai-sparkle-icon" />
          <span>ARIVU</span>
        </div>
        <button
          className="panel-action-btn"
          onClick={() => setMessages([{ id: 1, sender: 'ai', text: 'Chat history reset. Ready for MyLang code analysis.' }])}
          title="Clear Chat History"
          disabled={isLoading}
        >
          <RotateCcw size={13} />
        </button>
      </div>

      <div className="ai-quick-actions">
        <button className="quick-action-chip" onClick={() => handleSendMessage("Explain active code")} disabled={isLoading}>
          Explain Code
        </button>
        <button className="quick-action-chip" onClick={() => handleSendMessage("Generate struct example")} disabled={isLoading}>
          Struct Method
        </button>
        <button className="quick-action-chip" onClick={() => handleSendMessage("Check for errors")} disabled={isLoading}>
          Check Errors
        </button>
      </div>

      <div className="ai-messages-history">
        {messages.map(msg => {
          const parts = msg.sender === 'user' ? [{ type: 'text', content: msg.text }] : parseOutput(msg.text);
          return (
            <div key={msg.id} className={`chat-message ${msg.sender}`}>
              <div className="message-sender">
                {msg.sender === 'user' ? 'DEVELOPER' : 'ARIVU'}
              </div>
              <div className="message-body" style={{ width: '100%' }}>
                {parts.map((part, index) => (
                  part.type === 'code' ? (
                    <div key={index} className="ai-code-block-wrapper">
                      <div className="ai-code-block-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span>{part.language.toUpperCase()}</span>
                        <CopyButton text={part.content} />
                      </div>
                      <pre className="ai-code-block" style={{ margin: 0, padding: '8px', overflowX: 'auto', background: 'var(--bg-editor)' }}>
                        <code style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--accent-primary)' }}>{part.content}</code>
                      </pre>
                    </div>
                  ) : (
                    <div key={index} style={{ whiteSpace: 'pre-wrap', fontSize: '12px', lineHeight: '1.4', marginTop: index > 0 ? '6px' : 0 }}>
                      {part.content}
                    </div>
                  )
                ))}
              </div>
            </div>
          );
        })}
        {isLoading && (
          <div className="chat-message ai">
            <div className="message-sender">ARIVU</div>
            <div className="typing-dotsContainer">
              <span className="dot"></span>
              <span className="dot"></span>
              <span className="dot"></span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="ai-input-area">
        <div className="ai-input-wrapper">
          <input
            type="text"
            className="ai-input-field"
            placeholder={isLoading ? "Arivu is thinking..." : "Ask Arivu..."}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
            disabled={isLoading}
          />
          <button className="ai-send-btn" onClick={() => handleSendMessage()} title="Send prompt" disabled={isLoading || !inputText.trim()}>
            <Send size={13} />
          </button>
        </div>
      </div>
    </aside>
  );
}
