
import React, { useState, useRef, useEffect } from 'react';
import { LoadingState } from '../types';
import { SendIcon, StopIcon, PlusIcon, MicrophoneIcon, CloseIcon } from './Icons';

interface MessageInputProps {
    onSendMessage: (prompt: string, file?: File) => void;
    onStop: () => void;
    onToggleLive: () => void;
    loadingState: LoadingState;
}

export const MessageInput: React.FC<MessageInputProps> = ({ onSendMessage, onStop, onToggleLive, loadingState }) => {
    const [prompt, setPrompt] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [preview, setPreview] = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
        }
    }, [prompt]);

    useEffect(() => {
        if (!file) {
            setPreview(null);
            return;
        }
        const objectUrl = URL.createObjectURL(file);
        setPreview(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    const handleSend = () => {
        if (loadingState.isLoading || (!prompt.trim() && !file)) return;
        onSendMessage(prompt.trim(), file as File | undefined);
        setPrompt('');
        setFile(null);
        if(fileInputRef.current) fileInputRef.current.value = "";
    };
    
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            setFile(event.target.files[0]);
        }
    };

    const removeFile = () => {
        setFile(null);
        if(fileInputRef.current) fileInputRef.current.value = "";
    }

    return (
        <footer className="p-2 sm:p-4 bg-transparent flex-shrink-0">
            <div className="max-w-4xl mx-auto">
                <div className="relative">
                    {preview && (
                        <div className="absolute bottom-full left-0 mb-2 p-2 bg-[#2a2b2e] rounded-lg shadow-lg">
                            <img src={preview} className="max-h-32 rounded" alt="Preview" />
                             <button onClick={removeFile} className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold transition-transform hover:scale-110">
                                <CloseIcon className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                    <div className="bg-[#1e1f20] rounded-xl flex items-center shadow-lg p-2">
                        <button 
                          onClick={() => fileInputRef.current?.click()}
                          title="Görsel Yükle" 
                          className="p-2 rounded-full hover:bg-gray-700 transition-colors"
                        >
                            <PlusIcon />
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*,video/*"/>
                        
                        <button 
                          onClick={onToggleLive}
                          title="Canlı Sohbet" 
                          className="p-2 rounded-full hover:bg-gray-700 transition-colors"
                        >
                            <MicrophoneIcon />
                        </button>
                        
                        <textarea
                            ref={textareaRef}
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                            }}
                            placeholder="Bir mesaj gönderin..."
                            className="w-full bg-transparent p-2 text-gray-200 resize-none focus:outline-none max-h-40 overflow-y-auto"
                            rows={1}
                        />
                        <button 
                            onClick={loadingState.isLoading ? onStop : handleSend} 
                            disabled={!loadingState.isLoading && !prompt.trim() && !file}
                            className="p-2 rounded-full bg-blue-600 hover:bg-blue-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors flex-shrink-0"
                        >
                            {loadingState.isLoading ? <StopIcon /> : <SendIcon />}
                        </button>
                    </div>
                </div>
                <p className="text-xs text-center text-gray-500 mt-2">KeykitAI, Keykit Media Tarafından Geliştirilmiş Bir Yapay Zekadır</p>
            </div>
        </footer>
    );
};
