import React, { useState, useRef, useEffect } from 'react';
import { PanelProps } from '@grafana/data';
import { SimpleOptions } from 'types';
import { css, cx } from '@emotion/css';
import { useStyles2 } from '@grafana/ui';

interface Props extends PanelProps<SimpleOptions> {}

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
}

const getStyles = () => {
  return {
    wrapper: css`
      font-family: Open Sans;
      position: relative;
      display: flex;
      flex-direction: column;
      background: linear-gradient(to bottom right, #eff6ff, #e0e7ff);
    `,
    header: css`
      background: white;
      padding: 16px;
      display: flex;
      align-items: center;
      gap: 12px;
      border-bottom: 2px solid #c7d2fe;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    `,
    avatar: css`
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #4f46e5;
      color: white;
      font-weight: bold;
    `,
    headerText: css`
      h1 {
        margin: 0;
        font-size: 20px;
        font-weight: bold;
        color: #1f2937;
      }
      p {
        margin: 0;
        font-size: 12px;
        color: #6b7280;
      }
    `,
    messagesContainer: css`
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    `,
    messageRow: css`
      display: flex;
      align-items: flex-start;
      gap: 12px;
    `,
    messageRowUser: css`
      flex-direction: row-reverse;
    `,
    messageAvatar: css`
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-size: 14px;
      font-weight: bold;
    `,
    botAvatar: css`
      background: #d1d5db;
      color: #374151;
    `,
    userAvatar: css`
      background: #4f46e5;
      color: white;
    `,
    messageBubble: css`
      max-width: 60%;
      padding: 12px 16px;
      border-radius: 16px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
      font-size: 14px;
      line-height: 1.5;
    `,
    botBubble: css`
      background: white;
      color: #1f2937;
      border-top-left-radius: 4px;
    `,
    userBubble: css`
      background: #4f46e5;
      color: white;
      border-top-right-radius: 4px;
    `,
    typingIndicator: css`
      display: flex;
      gap: 4px;
      padding: 12px 16px;
      
      div {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #9ca3af;
        animation: bounce 1.4s infinite ease-in-out both;
      }
      
      div:nth-child(1) {
        animation-delay: -0.32s;
      }
      
      div:nth-child(2) {
        animation-delay: -0.16s;
      }
      
      @keyframes bounce {
        0%, 80%, 100% {
          transform: scale(0);
        }
        40% {
          transform: scale(1);
        }
      }
    `,
    inputArea: css`
      background: white;
      padding: 16px;
      border-top: 2px solid #c7d2fe;
      box-shadow: 0 -1px 3px rgba(0, 0, 0, 0.1);
    `,
    inputWrapper: css`
      display: flex;
      gap: 8px;
      max-width: 100%;
    `,
    input: css`
      flex: 1;
      padding: 12px 16px;
      border: 2px solid #d1d5db;
      border-radius: 24px;
      font-size: 14px;
      outline: none;
      transition: border-color 0.2s;
      
      &:focus {
        border-color: #4f46e5;
      }
    `,
    sendButton: css`
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: #4f46e5;
      color: white;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
      box-shadow: 0 2px 4px rgba(79, 70, 229, 0.3);
      
      &:hover:not(:disabled) {
        background: #4338ca;
        transform: scale(1.05);
      }
      
      &:active:not(:disabled) {
        transform: scale(0.95);
      }
      
      &:disabled {
        background: #d1d5db;
        cursor: not-allowed;
      }
    `,
  };
};

// Simple SVG icons as components
const BotIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
    <line x1="12" y1="2" x2="12" y2="7"/>
  </svg>
);

const UserIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

const SendIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="22" y1="2" x2="11" y2="13"/>
    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);

export const SimplePanel: React.FC<Props> = ({ options, data, width, height, fieldConfig, id }) => {
  
  const styles = useStyles2(getStyles);
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, text: "Hello! I'm your assistant. How can I help you today?", sender: 'bot' }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (inputValue.trim() === '') return;

    const userMessage: Message = {
      id: Date.now(),
      text: inputValue,
      sender: 'user'
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    setTimeout(() => {
      const botMessage: Message = {
        id: Date.now() + 1,
        text: generateBotResponse(inputValue),
        sender: 'bot'
      };
      setMessages(prev => [...prev, botMessage]);
      setIsTyping(false);
    }, 1000);
  };

  const generateBotResponse = (userInput: string): string => {
    const responses = [
      "That's an interesting question! Let me help you with that.",
      "I understand what you're asking. Here's what I think...",
      "Great question! Based on what you've said, I'd suggest...",
      "Thanks for sharing that. Here's my perspective...",
      "I'm here to assist! Let me provide some information about that."
    ];
    return responses[Math.floor(Math.random() * responses.length)];
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className={cx(
        styles.wrapper,
        css`
          width: ${width}px;
          height: ${height}px;
        `
      )}
    >
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.avatar}>
          <BotIcon />
        </div>
        <div className={styles.headerText}>
          <h1>AI Assistant</h1>
          <p>Online</p>
        </div>
      </div>

      {/* Messages Container */}
      <div className={styles.messagesContainer}>
        {messages.map((message) => (
          <div
            key={message.id}
            className={cx(
              styles.messageRow,
              message.sender === 'user' && styles.messageRowUser
            )}
          >
            <div
              className={cx(
                styles.messageAvatar,
                message.sender === 'user' ? styles.userAvatar : styles.botAvatar
              )}
            >
              {message.sender === 'user' ? <UserIcon /> : <BotIcon />}
            </div>
            <div
              className={cx(
                styles.messageBubble,
                message.sender === 'user' ? styles.userBubble : styles.botBubble
              )}
            >
              {message.text}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className={styles.messageRow}>
            <div className={cx(styles.messageAvatar, styles.botAvatar)}>
              <BotIcon />
            </div>
            <div className={cx(styles.messageBubble, styles.botBubble)}>
              <div className={styles.typingIndicator}>
                <div></div>
                <div></div>
                <div></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className={styles.inputArea}>
        <div className={styles.inputWrapper}>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className={styles.input}
          />
          <button
            onClick={handleSend}
            disabled={inputValue.trim() === ''}
            className={styles.sendButton}
          >
            <SendIcon />
          </button>
        </div>
      </div>
    </div>
  );
};