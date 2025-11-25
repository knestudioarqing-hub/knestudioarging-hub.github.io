import React from 'react';
import ReactMarkdown from 'react-markdown';
import { ChatMessage } from '../types';
import { Bot, User, Cpu } from 'lucide-react';

interface MessageBubbleProps {
  message: ChatMessage;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[85%] md:max-w-[70%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-start gap-3`}>
        
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center shadow-sm ${
          isUser ? 'bg-blue-600 text-white' : 'bg-emerald-500 text-white'
        }`}>
          {isUser ? <User size={18} /> : <Bot size={18} />}
        </div>

        {/* Content Bubble */}
        <div className={`flex flex-col overflow-hidden shadow-sm border ${
          isUser 
            ? 'bg-white border-blue-100 rounded-2xl rounded-tr-sm' 
            : 'bg-white border-gray-100 rounded-2xl rounded-tl-sm'
        }`}>
          {/* Optional Image */}
          {message.image && (
            <div className="p-2 pb-0">
               <img 
                 src={`data:image/jpeg;base64,${message.image}`} 
                 alt="Uploaded content" 
                 className="max-h-64 rounded-lg object-cover border border-gray-100"
               />
            </div>
          )}

          {/* Text Content */}
          <div className={`px-4 py-3 prose prose-sm max-w-none ${
            isUser ? 'text-gray-800' : 'text-gray-700'
          }`}>
             {/* Using ReactMarkdown for nice formatting of AI responses */}
             <ReactMarkdown 
                components={{
                    // Override some markdown styles to fit the bubble
                    p: ({node, ...props}) => <p className="m-0 leading-relaxed" {...props} />,
                    a: ({node, ...props}) => <a className="text-blue-600 underline hover:text-blue-800" {...props} />,
                    code: ({node, className, children, ...props}) => {
                        const match = /language-(\w+)/.exec(className || '')
                        return (
                            <code className={`${className} bg-gray-100 px-1 py-0.5 rounded text-sm font-mono text-pink-600`} {...props}>
                                {children}
                            </code>
                        )
                    }
                }}
             >
                {message.content}
             </ReactMarkdown>
             
             {/* Cursor for streaming effect */}
             {message.isStreaming && (
               <span className="inline-block w-2 h-4 ml-1 align-middle bg-emerald-500 animate-pulse"></span>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};
