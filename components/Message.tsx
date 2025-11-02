import React, { useEffect, useMemo } from 'react';
import { ChatMessage, MessagePart } from '../types';
import { UserAvatar, KeykitAIAvatar } from './Icons';

declare global {
    interface Window {
        marked: any;
    }
}

const MessagePartContent: React.FC<{ part: MessagePart }> = ({ part }) => {
    const renderedHtml = useMemo(() => {
        if (part.text) {
             if (window.marked) {
                return { __html: window.marked.parse(part.text) };
            }
            return { __html: part.text.replace(/\n/g, '<br />') }; // Fallback
        }
        return null;
    }, [part.text]);

    if (renderedHtml) {
        return <div className="prose prose-invert max-w-none prose-p:my-2 prose-headings:my-3" dangerouslySetInnerHTML={renderedHtml} />;
    }

    if (part.inlineData) {
        const src = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        if (part.inlineData.mimeType.startsWith('image/')) {
            return <img src={src} alt="content" className="max-w-xs rounded-lg mt-2" />;
        }
        if (part.inlineData.mimeType.startsWith('video/')) {
            return <video src={src} controls className="max-w-xs rounded-lg mt-2" />;
        }
    }
    return null;
};

export const Message: React.FC<{ message: ChatMessage }> = ({ message }) => {
    const isUser = message.role === 'user';
    const hasContent = message.parts.some(p => p.text || p.inlineData);

    return (
        <div className={`flex items-start gap-3 w-full ${isUser ? 'justify-end' : ''}`}>
            <div className="flex-shrink-0">
                {isUser ? <UserAvatar /> : <KeykitAIAvatar />}
            </div>
            <div className={`p-3 rounded-xl flex flex-col max-w-[80%] ${isUser ? 'bg-blue-600' : 'bg-[#1e1f20]'}`}>
                {hasContent ? (
                    message.parts.map((part, index) => (
                        <MessagePartContent key={index} part={part} />
                    ))
                ) : (
                    // Loading indicator
                    <div className="flex items-center space-x-1.5 py-1">
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0s' }}></span>
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></span>
                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></span>
                    </div>
                )}
            </div>
        </div>
    );
};
