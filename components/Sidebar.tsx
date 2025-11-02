import React from 'react';
import { User, ChatListItem } from '../types';
import { NewChatIcon, CloseIcon, MessageIcon } from './Icons';

interface SidebarProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    onNewChat: () => void;
    onLoadChat: (chatId: string) => void;
    user: User | null;
    chatList: ChatListItem[];
    currentChatId: string | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen, onNewChat, onLoadChat, user, chatList, currentChatId }) => {
    return (
        <>
            {/* Mobile menu backdrop */}
            <div 
                className={`fixed inset-0 bg-black bg-opacity-50 z-20 sm:hidden transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setIsOpen(false)}
            />

            {/* Sidebar */}
            <aside className={`fixed top-0 left-0 h-full bg-[#1e1f20] p-4 flex flex-col border-r border-gray-700 z-30 transition-transform duration-300 w-64 ${isOpen ? 'translate-x-0' : '-translate-x-full'} sm:relative sm:translate-x-0`}>
                <div className="w-full flex justify-between items-center mb-4">
                    <button 
                        onClick={() => {
                            onNewChat();
                            setIsOpen(false);
                        }}
                        className="p-3 rounded-xl bg-gray-800 hover:bg-gray-700 transition-colors flex items-center space-x-3 w-full"
                    >
                        <NewChatIcon />
                        <span className="font-medium">Yeni Sohbet</span>
                    </button>
                    <button 
                        title="Menüyü Kapat" 
                        className="p-2 rounded-full hover:bg-gray-700 transition-colors sm:hidden"
                        onClick={() => setIsOpen(false)}
                    >
                        <CloseIcon />
                    </button>
                </div>

                <div className="w-full flex-1 flex flex-col space-y-2 overflow-hidden">
                    <hr className="border-gray-600 w-full" />
                    <h3 className="text-sm font-medium text-gray-400 px-2 pt-2">Sohbet Geçmişi</h3>
                    <div className="w-full flex-1 space-y-1 overflow-y-auto">
                        {user ? (
                            chatList.length > 0 ? (
                                chatList.map(chat => (
                                    <button 
                                        key={chat.id}
                                        onClick={() => {
                                            onLoadChat(chat.id)
                                            setIsOpen(false);
                                        }}
                                        className={`flex items-center w-full p-2 rounded-lg cursor-pointer transition-colors text-left ${currentChatId === chat.id ? 'bg-gray-700' : 'hover:bg-gray-800'}`}
                                    >
                                        <MessageIcon />
                                        <span className="ml-2 overflow-hidden text-ellipsis whitespace-nowrap text-sm">{chat.title}</span>
                                    </button>
                                ))
                            ) : (
                                <p className="text-xs text-gray-500 p-2">Henüz sohbet geçmişi yok.</p>
                            )
                        ) : (
                             <div className="flex items-center w-full p-2 rounded-lg cursor-not-allowed opacity-50">
                                 <MessageIcon />
                                 <span className="ml-2 overflow-hidden text-ellipsis whitespace-nowrap text-sm">Giriş yapın...</span>
                             </div>
                        )}
                    </div>
                    
                    <div className="mt-auto pt-2 border-t border-gray-700">
                        {user ? (
                            <>
                                <span className="text-xs text-gray-500">Giriş yapıldı:</span>
                                <p className="text-xs text-gray-400 break-all">{user.email}</p>
                            </>
                        ) : (
                             <p className="text-xs text-gray-400">Giriş yapılmadı.</p>
                        )}
                    </div>
                </div>
            </aside>
        </>
    );
};
