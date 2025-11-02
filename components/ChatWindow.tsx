import React, { useEffect, useRef } from 'react';
import { ChatMessage } from '../types';
import { Message } from './Message';
import { WelcomeScreen } from './WelcomeScreen';

interface ChatWindowProps {
    chatHistory: ChatMessage[];
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ chatHistory }) => {
    const chatContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatHistory]);

    return (
        <div ref={chatContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 relative">
            {chatHistory.length === 0 ? (
                <WelcomeScreen />
            ) : (
                chatHistory.map((message, index) => (
                    <Message key={index} message={message} />
                ))
            )}
        </div>
    );
};