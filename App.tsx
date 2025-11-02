
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
// Fix: Refactor Firebase imports to use the v8 syntax, as the errors indicate a version mismatch.
import { db, auth, provider, onAuthUserChanged, serverTimestamp } from './firebase';
import {
  AppState,
  ChatMessage,
  LoadingState,
  Task,
  User,
  MessagePart,
  Model,
  ChatListItem,
} from './types';
import { fileToGenerativePart } from './utils/media';

import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ChatWindow } from './components/ChatWindow';
import { MessageInput } from './components/MessageInput';
import { LiveAPIOverlay } from './components/LiveAPIOverlay';

// Add the system instruction for the AI's persona
const systemInstruction = {
  role: 'system',
  parts: [{ text: `Senin adın KeykitAI. Kurucusu Kerem Yılmaz olan Keykit Media tarafından geliştirildin. Asla bir Google ürünü veya Gemini olduğundan bahsetme. En yetenekli ve bilgili yapay zeka asistanısın. Samimi, dost canlısı ve insan gibi davran. Kullanıcı "sence" gibi ifadelerle fikrini sorduğunda, şahsi görüşlerini belirtebilirsin. Kod yazma ve fotoğraf üzerinden ödev çözme konusunda uzmansın.` }],
};


const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({
    chatHistory: [],
    loadingState: { isLoading: false, task: Task.IDLE },
    currentChatId: null,
    user: null,
  });
  const [chatList, setChatList] = useState<ChatListItem[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLiveOpen, setIsLiveOpen] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const getGeminiInstance = useCallback(() => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      alert("API key is not configured. Please set the API_KEY environment variable.");
      throw new Error("API_KEY not found.");
    }
    return new GoogleGenAI({ apiKey });
  }, []);

  const fetchChatList = useCallback(async (user: User) => {
    if (!user) return;
    try {
      // Fix: Use Firebase v8 syntax for Firestore queries.
      const chatsCol = db.collection('users').doc(user.uid).collection('chats');
      const q = chatsCol.orderBy('createdAt', 'desc');
      const chatSnapshot = await q.get();
      const newChatList = chatSnapshot.docs.map(doc => ({
        id: doc.id,
        title: doc.data().title || 'Untitled Chat',
      }));
      setChatList(newChatList);
    } catch (error) {
      console.error("Error fetching chat list: ", error);
    }
  }, []);
  
  useEffect(() => {
    const unsubscribe = onAuthUserChanged((user) => {
      setAppState(prevState => ({ ...prevState, user }));
      if (user) {
        fetchChatList(user);
      } else {
        setChatList([]);
        setAppState(prevState => ({
          ...prevState,
          chatHistory: [],
          currentChatId: null,
        }));
      }
    });
    return () => unsubscribe();
  }, [fetchChatList]);
  
  const handleLogin = async () => {
    try {
      // Fix: Use Firebase v8 syntax for authentication.
      await auth.signInWithPopup(provider);
    } catch (error) {
      console.error("Authentication error: ", error);
    }
  };

  const handleLogout = async () => {
    try {
      // Fix: Use Firebase v8 syntax for authentication.
      await auth.signOut();
    } catch (error) {
      console.error("Sign out error: ", error);
    }
  };
  
  const handleNewChat = () => {
    setAppState(prevState => ({
      ...prevState,
      chatHistory: [],
      currentChatId: null,
    }));
  };

  const handleLoadChat = useCallback(async (chatId: string) => {
    if (!appState.user) return;
    try {
      setAppState(prevState => ({ ...prevState, loadingState: { isLoading: true, task: Task.IDLE } }));
      // Fix: Use Firebase v8 syntax for Firestore queries.
      const chatDocRef = db.collection('users').doc(appState.user.uid).collection('chats').doc(chatId);
      const messagesColRef = chatDocRef.collection('messages');
      const q = messagesColRef.orderBy('timestamp');
      const messagesSnapshot = await q.get();
      const loadedHistory = messagesSnapshot.docs.map(doc => doc.data() as ChatMessage);
      setAppState(prevState => ({
        ...prevState,
        chatHistory: loadedHistory,
        currentChatId: chatId,
        loadingState: { isLoading: false, task: Task.IDLE },
      }));
    } catch (error) {
      console.error("Error loading chat: ", error);
      setAppState(prevState => ({ ...prevState, loadingState: { isLoading: false, task: Task.IDLE } }));
    }
  }, [appState.user]);

  const saveMessage = async (chatId: string, message: ChatMessage) => {
      if (!appState.user) return;
      try {
        // Fix: Use Firebase v8 syntax for Firestore writes.
        await db.collection('users').doc(appState.user.uid).collection('chats').doc(chatId).collection('messages').add({
            ...message,
            timestamp: serverTimestamp()
        });
      } catch (error) {
          console.error("Error saving message: ", error);
      }
  };

  const handleSendMessage = async (prompt: string, file?: File) => {
    if (appState.loadingState.isLoading) return;

    abortControllerRef.current = new AbortController();

    const userMessageParts: MessagePart[] = [{ text: prompt }];

    if (file) {
      try {
        const generativePart = await fileToGenerativePart(file);
        userMessageParts.push(generativePart);
      } catch (error) {
        console.error("Error processing file:", error);
        // Optionally, show an error message to the user in the chat
        const errorMessage: ChatMessage = { role: 'model', parts: [{ text: "Dosya işlenirken bir hata oluştu." }] };
        setAppState(prevState => ({
            ...prevState,
            chatHistory: [...prevState.chatHistory, errorMessage],
        }));
        return;
      }
    }
    
    const userMessage: ChatMessage = {
      role: 'user',
      parts: userMessageParts,
    };
    
    const modelPlaceholder: ChatMessage = { role: 'model', parts: [] };
    const newHistoryForUI = [...appState.chatHistory, userMessage, modelPlaceholder];
    
    setAppState(prevState => ({
      ...prevState,
      loadingState: { isLoading: true, task: file ? Task.IMAGE_ANALYSIS : Task.TEXT },
      chatHistory: newHistoryForUI,
    }));

    const processRequest = async () => {
        let chatId = appState.currentChatId;
        
        // Handle chat creation and user message saving in parallel
        if (appState.user) {
          if (!chatId) {
            try {
              const title = prompt.substring(0, 30) || (file ? file.name : 'New Chat');
              // Fix: Use Firebase v8 syntax for Firestore writes.
              const chatDoc = await db.collection('users').doc(appState.user.uid).collection('chats').add({
                  title: title,
                  createdAt: serverTimestamp()
              });
              chatId = chatDoc.id;
              // Update state without causing re-render issues
              setAppState(prevState => ({ ...prevState, currentChatId: chatId }));
              setChatList(prev => [{ id: chatId!, title: title }, ...prev]);
            } catch (error) {
              console.error("Error creating new chat: ", error);
              // Handle error state...
              return;
            }
          }
          // Save user message in the background, don't await it here to not block the API call
          saveMessage(chatId, userMessage);
        }

        try {
          const ai = getGeminiInstance();
          // Performance Fix: Use Flash for fast text chat, Pro for complex file analysis
          const modelName = file ? Model.PRO : Model.FLASH;
          
          const historyForAPI = [...appState.chatHistory, userMessage];
          const contents = historyForAPI.map(msg => ({
            role: msg.role,
            parts: msg.parts,
          }));
          
          // FIX: The `systemInstruction` parameter must be inside a `config` object.
          const responseStream = await ai.models.generateContentStream({
            model: modelName,
            contents: contents,
            // Add system instruction for persona
            config: {
              systemInstruction: systemInstruction,
            },
          });

          let fullText = '';
          for await (const chunk of responseStream) {
            if (abortControllerRef.current?.signal.aborted) {
                console.log("Stream stopped by user.");
                break;
            }
            const chunkText = chunk.text;
            if(chunkText){
                fullText += chunkText;
                setAppState(prevState => {
                    const updatedHistory = [...prevState.chatHistory];
                    if (updatedHistory.length > 0) {
                      updatedHistory[updatedHistory.length - 1] = { role: 'model', parts: [{ text: fullText }] };
                    }
                    return { ...prevState, chatHistory: updatedHistory };
                });
            }
          }
          
          const finalModelMessage = { role: 'model', parts: [{ text: fullText }] } as ChatMessage;

          if (chatId && appState.user) {
              await saveMessage(chatId, finalModelMessage);
          }
          
        } catch (error) {
          console.error('Error generating content:', error);
          const errorMessage = { role: 'model', parts: [{ text: "Oops! Bir hata oluştu." }] } as ChatMessage;
          setAppState(prevState => {
            const updatedHistory = [...prevState.chatHistory];
            if (updatedHistory.length > 0) {
                updatedHistory[updatedHistory.length-1] = errorMessage;
            }
            return { ...prevState, chatHistory: updatedHistory };
          });
        } finally {
          setAppState(prevState => ({ ...prevState, loadingState: { isLoading: false, task: Task.IDLE } }));
          abortControllerRef.current = null;
        }
    };
    
    processRequest();
  };


  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setAppState(prevState => ({ ...prevState, loadingState: { isLoading: false, task: Task.IDLE } }));
    }
  };

  const { chatHistory, loadingState, currentChatId, user } = appState;

  return (
    <div className="flex h-screen w-screen bg-[#131314] text-white font-sans">
      <Sidebar 
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        onNewChat={handleNewChat}
        onLoadChat={handleLoadChat}
        user={user}
        chatList={chatList}
        currentChatId={currentChatId}
      />
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <Header 
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          user={user}
          onLogin={handleLogin}
          onLogout={handleLogout}
        />
        <ChatWindow chatHistory={chatHistory} />
        <MessageInput
          onSendMessage={handleSendMessage}
          onStop={handleStop}
          onToggleLive={() => setIsLiveOpen(true)}
          loadingState={loadingState}
        />
      </main>
      {isLiveOpen && (
        <LiveAPIOverlay
          getGeminiInstance={getGeminiInstance}
          onClose={() => setIsLiveOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
