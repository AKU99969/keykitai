
import React from 'react';

export const WelcomeScreen: React.FC = () => {
    return (
        <div className="flex-1 flex flex-col justify-center items-center text-center p-4">
            <h1 className="text-4xl sm:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500 mb-6">
                Merhaba, ben KeykitAI
            </h1>

            <div className="bg-gradient-to-r from-gray-800 via-gray-900 to-black border border-gray-700 rounded-xl p-6 max-w-2xl text-left shadow-2xl">
                <div className="flex items-center justify-center mb-4">
                    <svg className="w-10 h-10 text-purple-400 mr-3 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c.251.023.501.05.75.082m.75.082a2.25 2.25 0 002.25 2.25v5.714a2.25 2.25 0 00.659 1.591L19 14.5M9.75 3.104c.251.023.501.05.75.082M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <h3 className="text-xl font-bold text-white">Keykit Media Tarafından Geliştirildim</h3>
                </div>
                <div className="text-gray-300 text-sm leading-relaxed space-y-2">
                    <p><strong>Size nasıl yardımcı olabilirim?</strong></p>
                    <ul className="list-disc list-inside space-y-2 pl-2">
                        <li>
                            <strong>Uzman Kodlama Yardımı:</strong> Bir Python scriptine mi ihtiyacınız var? Veya bir JavaScript fonksiyonunu mu optimize etmek istiyorsunuz? Bana sormanız yeterli.
                        </li>
                        <li>
                            <strong>Fotoğraftan Ödev Çözümü:</strong> Zorlandığınız bir matematik veya fizik sorusunun fotoğrafını yükleyin, size adım adım çözümünü anlatayım.
                        </li>
                        <li>
                            <strong>Yaratıcı İçerikler:</strong> "Fütüristik bir şehir videosu oluştur" diyerek videolar veya "Ay'da kahve içen bir kedi çiz" diyerek görseller yaratın.
                        </li>
                         <li>
                            <strong>Canlı Sohbet:</strong> Sağ alttaki mikrofon ikonuna tıklayarak benimle gerçek zamanlı olarak konuşabilirsiniz.
                        </li>
                    </ul>
                </div>
            </div>
             <p className="text-gray-400 mt-6 text-sm">Başlamak için aşağıya bir mesaj yazın veya bir dosya yükleyin.</p>
        </div>
    );
};
