import React from 'react';
import { User } from '../types';
import { BrandIcon, MenuIcon } from './Icons';

interface HeaderProps {
    onToggleSidebar: () => void;
    user: User | null;
    onLogin: () => void;
    onLogout: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar, user, onLogin, onLogout }) => {
    return (
        <header className="p-2 sm:p-4 bg-[#1e1f20] flex justify-between items-center border-b border-gray-700 flex-shrink-0">
            <div className="flex items-center space-x-2">
                <button
                    onClick={onToggleSidebar}
                    className="p-2 rounded-full hover:bg-gray-700 transition-colors sm:hidden"
                    title="Menüyü Aç"
                >
                    <MenuIcon />
                </button>
                <div className="flex items-center space-x-2">
                    <BrandIcon />
                    <h1 className="text-xl font-semibold text-gray-200">KeykitAI</h1>
                </div>
            </div>
            <div>
                {user ? (
                    <button
                        onClick={onLogout}
                        className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-500 transition-colors"
                    >
                        Çıkış Yap
                    </button>
                ) : (
                    <button
                        onClick={onLogin}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors"
                    >
                        Giriş Yap
                    </button>
                )}
            </div>
        </header>
    );
};
