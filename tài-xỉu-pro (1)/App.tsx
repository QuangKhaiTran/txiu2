import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { GameState, BetOption, HistoryRecord, CHIP_VALUES } from './types';
import { Dice } from './components/Dice';
import { Plate } from './components/Plate';
import { Volume2, VolumeX, Menu, DollarSign, Users, RefreshCw, Flame, User, Zap, Check, Music, Music4, Play, Star, MessageSquare, MessageSquareOff, Plus, ArrowUpRight, X, Wallet, CreditCard, Banknote, History, Clock } from 'lucide-react';

const TIMER_DURATION = 20; 
const AUTO_OPEN_DELAY = 4000;
const SHAKE_DURATION = 2000;

// Sound URLs
const SOUNDS = {
  shake: 'https://assets.mixkit.co/active_storage/sfx/2003/2003-preview.mp3', // Dice rolling
  bet: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',   // Chip click
  win: 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3',   // Jackpot
  tick: 'https://assets.mixkit.co/active_storage/sfx/2578/2578-preview.mp3',  // Clock tick
  open: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3',  // Whoosh
  confirm: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3', // Mechanical click
  chipFly: 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3', // Soft whoosh
  chat: 'https://assets.mixkit.co/active_storage/sfx/2346/2346-preview.mp3', // Pop sound
  cash: 'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3' // Cash register
};

// Ambient Background Music (Free royalty free example)
const BGM_URL = "https://cdn.pixabay.com/download/audio/2022/03/24/audio_344c206980.mp3?filename=lounge-house-11002.mp3";

// Decorative Corner SVG
const CornerOrnament: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`w-6 h-6 ${className}`} xmlns="http://www.w3.org/2000/svg">
    <path d="M2 2H8C8 2 8 4 6 4H4V6C4 8 2 8 2 8V2Z" fill="currentColor"/>
    <path d="M22 2H16C16 2 16 4 18 4H20V6C20 8 22 8 22 8V2Z" fill="currentColor" transform="rotate(90 12 12)"/>
    <path d="M2 22H8C8 22 8 20 6 20H4V18C4 16 2 16 2 16V22Z" fill="currentColor" transform="rotate(-90 12 12)"/>
    <path d="M22 22H16C16 22 16 20 18 20H20V18C20 16 22 16 22 16V22Z" fill="currentColor" transform="rotate(180 12 12)"/>
  </svg>
);

// --- VISUAL EFFECTS COMPONENTS ---

// 1. Flying Chip Animation
interface FlyingChipData {
    id: number;
    start: { x: number, y: number };
    target: BetOption;
    value: number;
}
const FlyingChip: React.FC<{ data: FlyingChipData, onComplete: () => void }> = ({ data, onComplete }) => {
    // We approximate the target relative to the bottom center (start)
    // TAI is Left/Up, XIU is Right/Up
    const tx = data.target === 'TAI' ? '-25vw' : '25vw';
    const ty = '-40vh'; 

    return (
        <div 
            className="fixed bottom-10 left-1/2 w-10 h-10 rounded-full z-[100] animate-fly-chip pointer-events-none"
            style={{ 
                '--tx': tx, 
                '--ty': ty,
                marginLeft: '-20px' // Center horizontally
            } as React.CSSProperties}
            onAnimationEnd={onComplete}
        >
             <div className="w-full h-full rounded-full border-2 border-dashed border-white/50 bg-yellow-500 shadow-xl flex items-center justify-center">
                 <div className="w-3/4 h-3/4 bg-white/20 rounded-full"></div>
             </div>
        </div>
    );
};

// 2. Coin Rain
const CoinRain = ({ active }: { active: boolean }) => {
    if (!active) return null;
    return (
        <div className="fixed inset-0 pointer-events-none z-[80] overflow-hidden">
            {Array.from({ length: 40 }).map((_, i) => (
                <div
                    key={i}
                    className="absolute animate-coin-fall flex items-center justify-center"
                    style={{
                        left: `${Math.random() * 100}%`,
                        top: `-60px`,
                        animationDuration: `${1.5 + Math.random() * 1.5}s`,
                        animationDelay: `${Math.random() * 0.5}s`,
                    }}
                >
                    <div className="w-8 h-8 rounded-full bg-yellow-400 border-2 border-yellow-200 shadow-lg flex items-center justify-center animate-spin text-yellow-700 font-bold">
                         $
                    </div>
                </div>
            ))}
        </div>
    );
};

// 3. Big Win Popup
const BigWinPopup = ({ amount, onClose }: { amount: number, onClose: () => void }) => {
    const [displayAmount, setDisplayAmount] = useState(0);

    useEffect(() => {
        let start = 0;
        const duration = 1500;
        const increment = amount / (duration / 16);
        
        const timer = setInterval(() => {
            start += increment;
            if (start >= amount) {
                setDisplayAmount(amount);
                clearInterval(timer);
            } else {
                setDisplayAmount(Math.floor(start));
            }
        }, 16);
        
        // Auto close after 4 seconds
        const closeTimer = setTimeout(onClose, 4000);
        return () => { clearInterval(timer); clearTimeout(closeTimer); };
    }, [amount, onClose]);

    return (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-pop-in">
            <div className="relative flex flex-col items-center justify-center">
                {/* Rotating Rays */}
                <div className="absolute inset-0 w-[800px] h-[800px] -translate-x-1/2 -translate-y-1/2 top-1/2 left-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,gold_20deg,transparent_40deg,gold_60deg,transparent_80deg,gold_100deg,transparent_120deg,gold_140deg,transparent_160deg,gold_180deg,transparent_200deg,gold_220deg,transparent_240deg,gold_260deg,transparent_280deg,gold_300deg,transparent_320deg,gold_340deg,transparent_360deg)] opacity-30 animate-spin-slow pointer-events-none rounded-full blur-xl"></div>
                
                <h1 className="text-7xl md:text-9xl font-game text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-yellow-400 to-yellow-800 drop-shadow-[0_10px_0_#854d0e] mb-4 animate-bounce">
                    THẮNG LỚN
                </h1>
                
                <div className="text-5xl md:text-7xl font-black text-white font-mono tracking-wider text-glow-gold scale-110">
                    +{new Intl.NumberFormat('vi-VN').format(displayAmount)}
                </div>
                
                <div className="mt-8 px-8 py-3 bg-red-600 rounded-full font-bold text-xl shadow-[0_0_20px_red] animate-pulse cursor-pointer hover:scale-110 transition-transform" onClick={onClose}>
                    NHẬN TIỀN
                </div>
            </div>
        </div>
    );
};

// 4. Winner Ticker
const WinnerTicker = () => {
    const [messages, setMessages] = useState<string[]>([
        "Chúc mừng User938*** vừa thắng 500K",
        "Chúc mừng minh*** vừa nổ hũ 20M",
        "Chúc mừng long*** vừa thắng 2M",
        "Chúc mừng User112*** vừa thắng 100K",
    ]);

    useEffect(() => {
        const interval = setInterval(() => {
            const users = ["hung", "dung", "tuan", "long", "minh", "hien", "trang", "vy", "User" + Math.floor(Math.random()*1000)];
            const amounts = ["100K", "200K", "500K", "1M", "2M", "5M", "10M"];
            const user = users[Math.floor(Math.random() * users.length)];
            const amount = amounts[Math.floor(Math.random() * amounts.length)];
            const msg = `Chúc mừng ${user}*** vừa thắng ${amount}`;
            setMessages(prev => [msg, ...prev.slice(0, 5)]); // Keep it updating
        }, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="w-full bg-black/60 backdrop-blur-sm overflow-hidden h-6 flex items-center border-b border-white/5">
            <div className="whitespace-nowrap animate-marquee flex gap-12 text-xs font-medium text-yellow-300">
                {messages.map((m, i) => (
                    <span key={i} className="flex items-center gap-1"><Star size={10} fill="yellow" /> {m}</span>
                ))}
                {/* Duplicate for seamless loop */}
                {messages.map((m, i) => (
                    <span key={`dup-${i}`} className="flex items-center gap-1"><Star size={10} fill="yellow" /> {m}</span>
                ))}
            </div>
        </div>
    );
};

// 5. Fake Chat
interface ChatMsg { id: number; user: string; text: string; }
const FakeChat = ({ soundEnabled, playSound }: { soundEnabled: boolean, playSound: (k: string) => void }) => {
    const [messages, setMessages] = useState<ChatMsg[]>([]);
    
    useEffect(() => {
        const interval = setInterval(() => {
            if (Math.random() > 0.4) return; // Randomize timing
            
            const users = ["Đại Gia", "Thánh Tài", "Xỉu Chủ", "Bình Dân", "ProVip", "Noname", "Cao Thủ"];
            const texts = ["Tài đi ae", "Xỉu chắc rồi", "Cầu bệt đẹp", "All in Tài", "Chết tôi rồi", "Húp!", "Về bờ", "Lẻ Tài Chẵn Xỉu", "Nổ hũ đi"];
            
            const newUser = users[Math.floor(Math.random() * users.length)];
            const newText = texts[Math.floor(Math.random() * texts.length)];
            const newId = Date.now();
            
            // Add new message
            setMessages(prev => {
                const newList = [...prev, { id: newId, user: newUser, text: newText }];
                return newList.slice(-4); // Keep max 4 in DOM to prevent overload
            });

            if (soundEnabled) playSound('chat');

            // Remove message after 4 seconds
            setTimeout(() => {
                setMessages(prev => prev.filter(m => m.id !== newId));
            }, 4000);

        }, 2000); // Generate new message every ~2s (subject to random check)
        return () => clearInterval(interval);
    }, [soundEnabled, playSound]);

    return (
        <div className="absolute top-2 left-2 w-32 flex flex-col gap-1.5 pointer-events-none z-50">
            {messages.map((msg) => (
                <div key={msg.id} className="animate-chat-in bg-black/60 backdrop-blur-md rounded px-2 py-1 border-l-2 border-yellow-500 shadow-sm flex flex-col">
                    <span className="text-[9px] font-bold text-yellow-400 leading-tight truncate">{msg.user}</span>
                    <span className="text-[9px] text-white leading-tight break-words">{msg.text}</span>
                </div>
            ))}
        </div>
    );
};

// 6. Banking Modal
const BankingModal = ({ type, isOpen, onClose, balance, onDeposit, onWithdraw, transactions }: any) => {
    const [amount, setAmount] = useState('');
    const [activeTab, setActiveTab] = useState<'DEPOSIT' | 'WITHDRAW' | 'HISTORY'>(type);

    useEffect(() => {
        if (isOpen) setActiveTab(type);
    }, [isOpen, type]);

    if (!isOpen) return null;

    const depositOptions = [50000, 100000, 200000, 500000, 1000000, 5000000];
    
    const handleAction = () => {
        const numAmount = parseInt(amount.replace(/\D/g, ''));
        if (!numAmount || numAmount <= 0) return;

        if (activeTab === 'DEPOSIT') {
            onDeposit(numAmount);
        } else if (activeTab === 'WITHDRAW') {
            if (numAmount > balance) {
                alert("Số dư không đủ!");
                return;
            }
            onWithdraw(numAmount);
        }
        setAmount('');
        // onClose(); // Keep open for multiple transactions or switch to history
        setActiveTab('HISTORY');
    };

    return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-pop-in">
            <div className="w-full max-w-md bg-gradient-to-b from-zinc-800 to-zinc-900 rounded-2xl border border-yellow-600/30 shadow-2xl overflow-hidden flex flex-col h-[500px]">
                {/* Header */}
                <div className="flex justify-between items-center p-4 bg-black/40 border-b border-white/5 shrink-0">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        {activeTab === 'DEPOSIT' && <Plus className="text-green-500" />}
                        {activeTab === 'WITHDRAW' && <ArrowUpRight className="text-orange-500" />}
                        {activeTab === 'HISTORY' && <History className="text-blue-500" />}
                        {activeTab === 'DEPOSIT' ? 'NẠP TIỀN' : activeTab === 'WITHDRAW' ? 'RÚT TIỀN' : 'LỊCH SỬ GIAO DỊCH'}
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
                </div>

                {/* Tabs */}
                <div className="flex p-2 gap-2 bg-black/20 shrink-0">
                    <button 
                        onClick={() => setActiveTab('DEPOSIT')}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === 'DEPOSIT' ? 'bg-green-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        NẠP TIỀN
                    </button>
                    <button 
                        onClick={() => setActiveTab('WITHDRAW')}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === 'WITHDRAW' ? 'bg-orange-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        RÚT TIỀN
                    </button>
                    <button 
                        onClick={() => setActiveTab('HISTORY')}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === 'HISTORY' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        LỊCH SỬ
                    </button>
                </div>

                {/* Content */}
                <div className="p-4 sm:p-6 flex flex-col gap-4 flex-1 overflow-y-auto custom-scrollbar">
                    <div className="flex justify-between items-center text-sm text-gray-400 shrink-0">
                        <span>Số dư hiện tại:</span>
                        <span className="text-yellow-400 font-mono font-bold">{new Intl.NumberFormat('vi-VN').format(balance)} đ</span>
                    </div>

                    {activeTab === 'HISTORY' ? (
                        <div className="flex flex-col gap-2 h-full">
                            {transactions.length === 0 ? (
                                <div className="flex-1 flex flex-col items-center justify-center text-gray-500 opacity-50">
                                    <History size={48} className="mb-2" />
                                    <span className="text-sm">Chưa có giao dịch nào</span>
                                </div>
                            ) : (
                                transactions.map((tx: any) => (
                                    <div key={tx.id} className="bg-black/30 p-3 rounded-lg border border-white/5 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.type === 'DEPOSIT' ? 'bg-green-500/20 text-green-500' : 'bg-orange-500/20 text-orange-500'}`}>
                                                {tx.type === 'DEPOSIT' ? <Plus size={16} /> : <ArrowUpRight size={16} />}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-white font-bold text-sm">{tx.type === 'DEPOSIT' ? 'Nạp tiền' : 'Rút tiền'}</span>
                                                <span className="text-[10px] text-gray-500 flex items-center gap-1">
                                                    <Clock size={10} /> {tx.time}
                                                </span>
                                            </div>
                                        </div>
                                        <span className={`font-mono font-bold ${tx.type === 'DEPOSIT' ? 'text-green-400' : 'text-orange-400'}`}>
                                            {tx.type === 'DEPOSIT' ? '+' : '-'}{new Intl.NumberFormat('vi-VN').format(tx.amount)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    ) : (
                        <>
                            {activeTab === 'DEPOSIT' ? (
                                <div className="grid grid-cols-3 gap-2 shrink-0">
                                    {depositOptions.map(opt => (
                                        <button 
                                            key={opt}
                                            onClick={() => setAmount(opt.toString())}
                                            className="bg-gray-700 hover:bg-green-700/50 border border-white/5 rounded-lg py-3 text-xs sm:text-sm font-bold text-white transition-all active:scale-95"
                                        >
                                            {new Intl.NumberFormat('vi-VN').format(opt)}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3 shrink-0">
                                    <div className="flex items-center gap-2 bg-gray-800 p-3 rounded-lg border border-white/10">
                                        <Banknote className="text-gray-400" size={20} />
                                        <div className="flex-1">
                                            <div className="text-[10px] text-gray-500 uppercase">Ngân hàng thụ hưởng</div>
                                            <div className="text-white font-bold text-sm">VIETCOMBANK</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col gap-1 mt-2 shrink-0">
                                <label className="text-xs text-gray-400 ml-1">Nhập số tiền</label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        value={amount ? new Intl.NumberFormat('vi-VN').format(parseInt(amount.replace(/\D/g, '') || '0')) : ''}
                                        onChange={e => setAmount(e.target.value.replace(/\D/g, ''))}
                                        placeholder="0"
                                        className="w-full bg-black/50 border border-yellow-600/50 rounded-xl px-4 py-3 text-white font-bold font-mono text-xl focus:outline-none focus:border-yellow-500 text-right pr-12"
                                    />
                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">VNĐ</span>
                                </div>
                            </div>

                            <button 
                                onClick={handleAction}
                                className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg mt-auto transition-all active:scale-95 active:brightness-110 flex items-center justify-center gap-2
                                    ${activeTab === 'DEPOSIT' ? 'bg-gradient-to-r from-green-600 to-green-500 text-white' : 'bg-gradient-to-r from-orange-600 to-orange-500 text-white'}
                                `}
                            >
                                {activeTab === 'DEPOSIT' ? <Plus size={24} /> : <ArrowUpRight size={24} />}
                                {activeTab === 'DEPOSIT' ? 'XÁC NHẬN NẠP' : 'XÁC NHẬN RÚT'}
                            </button>

                            <p className="text-[10px] text-center text-gray-500 mt-2">
                                *Đây là phiên bản mô phỏng. Giao dịch được xử lý ngay lập tức.
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  // Game State
  const [hasStarted, setHasStarted] = useState(false);
  const [gameState, setGameState] = useState<GameState>(GameState.SHAKING);
  const [timeLeft, setTimeLeft] = useState(0);
  const [dice, setDice] = useState<number[]>([1, 1, 1]);
  const [isBowlOpen, setIsBowlOpen] = useState(false);
  
  // User State
  const [balance, setBalance] = useState(100000000); 
  const [selectedChip, setSelectedChip] = useState<number>(CHIP_VALUES[0]);
  const [bets, setBets] = useState<{ TAI: number; XIU: number }>({ TAI: 0, XIU: 0 });
  const [lastWin, setLastWin] = useState<number>(0);
  const [showBigWin, setShowBigWin] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  
  // Banking State
  const [showBanking, setShowBanking] = useState(false);
  const [bankingType, setBankingType] = useState<'DEPOSIT' | 'WITHDRAW' | 'HISTORY'>('DEPOSIT');
  const [transactions, setTransactions] = useState<Array<{id: number, type: 'DEPOSIT' | 'WITHDRAW', amount: number, time: string}>>([]);

  // Animation State
  const [flyingChips, setFlyingChips] = useState<FlyingChipData[]>([]);

  // Simulated Market State
  const [crowdBets, setCrowdBets] = useState<{ TAI: number; XIU: number; usersTai: number; usersXiu: number }>({ 
    TAI: 0, XIU: 0, usersTai: 0, usersXiu: 0 
  });
  
  // System State
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [sessionCount, setSessionCount] = useState<number>(582910);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false); 
  const [showChat, setShowChat] = useState(false);
  
  // Voice State
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Audio Refs
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});
  const bgmRef = useRef<HTMLAudioElement | null>(null);

  // Initialize Voices
  useEffect(() => {
    const updateVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
    };
    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
    return () => { window.speechSynthesis.onvoiceschanged = null; }
  }, []);

  // Initialize Audio
  useEffect(() => {
    Object.entries(SOUNDS).forEach(([key, url]) => {
      const audio = new Audio(url);
      audio.preload = "auto";
      audioRefs.current[key] = audio;
      audioRefs.current[key].volume = 0.5;
    });

    bgmRef.current = new Audio(BGM_URL);
    bgmRef.current.loop = true;
    bgmRef.current.volume = 0.2;

    return () => { bgmRef.current?.pause(); };
  }, []);

  // Handle Music Toggle
  useEffect(() => {
    if (!hasStarted) return;
    if (musicEnabled) {
        bgmRef.current?.play().catch(e => console.warn("BGM Play failed:", e));
    } else {
        bgmRef.current?.pause();
    }
  }, [musicEnabled, hasStarted]);

  const playSound = useCallback((key: string) => {
    if (!soundEnabled || !audioRefs.current[key]) return;
    const audio = audioRefs.current[key];
    const clone = audio.cloneNode() as HTMLAudioElement;
    clone.volume = audio.volume;
    if (key === 'bet' || key === 'win') {
        clone.playbackRate = 0.9 + Math.random() * 0.2;
    }
    // Softer chat sound
    if (key === 'chat') {
        clone.volume = 0.2; 
    }
    const playPromise = clone.play();
    if (playPromise !== undefined) {
        playPromise.catch(() => {});
    }
  }, [soundEnabled]);

  // Voice Function 
  const speak = useCallback((text: string, priority: boolean = false) => {
    if (!window.speechSynthesis || !soundEnabled) return;
    if (priority) window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    
    const viVoices = voices.filter(v => v.lang.includes('vi'));
    const femaleVoice = viVoices.find(v => 
        v.name.includes('Google Tiếng Việt') || 
        v.name.includes('Linh') || 
        v.name.includes('Mai') || 
        v.name.includes('Hoai My') ||
        v.name.includes('Female')
    );

    let selectedVoice = femaleVoice;
    let pitch = 1.1;

    if (!selectedVoice && viVoices.length > 0) {
        selectedVoice = viVoices[0];
        pitch = 1.6; 
    }

    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.pitch = pitch;
    utterance.rate = 1.1; 
    
    window.speechSynthesis.speak(utterance);
  }, [soundEnabled, voices]);

  // Background Particles
  const particles = useMemo(() => Array.from({ length: 15 }).map((_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    animationDuration: `${10 + Math.random() * 20}s`,
    animationDelay: `${Math.random() * 5}s`,
    size: `${2 + Math.random() * 4}px`
  })), []);

  // --- Logic Helpers ---

  const getRandomDice = () => [
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1
  ];

  const calculateResult = (currentDice: number[]): { total: number, result: BetOption } => {
    const total = currentDice.reduce((a, b) => a + b, 0);
    return {
      total,
      result: total > 10 ? 'TAI' : 'XIU'
    };
  };

  const handlePlaceBet = (option: BetOption) => {
    if (gameState !== GameState.WAITING) return;
    if (balance < selectedChip) return;

    playSound('bet');
    setBalance(prev => prev - selectedChip);
    setBets(prev => ({ ...prev, [option]: prev[option] + selectedChip }));
    setIsConfirmed(false); 

    // Trigger Chip Animation
    const newChip: FlyingChipData = {
        id: Date.now() + Math.random(),
        start: { x: 0, y: 0 },
        target: option,
        value: selectedChip
    };
    setFlyingChips(prev => [...prev, newChip]);
  };

  const removeFlyingChip = (id: number) => {
      setFlyingChips(prev => prev.filter(c => c.id !== id));
      // Optional: Play a "landed" sound here
      // playSound('chipLand');
  };

  const handleConfirm = () => {
    if (bets.TAI === 0 && bets.XIU === 0) return;
    playSound('confirm');
    setIsConfirmed(true);
    speak("Đã xác nhận cược");
  };

  // --- Banking Helpers ---
  const handleDeposit = (amount: number) => {
    playSound('cash');
    setBalance(prev => prev + amount);
    setTransactions(prev => [{
        id: Date.now(),
        type: 'DEPOSIT',
        amount: amount,
        time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})
    }, ...prev]);
    speak("Nạp tiền thành công");
  };

  const handleWithdraw = (amount: number) => {
    playSound('cash');
    setBalance(prev => prev - amount);
    setTransactions(prev => [{
        id: Date.now(),
        type: 'WITHDRAW',
        amount: amount,
        time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})
    }, ...prev]);
    speak("Rút tiền thành công");
  };

  const openBanking = (type: 'DEPOSIT' | 'WITHDRAW') => {
      setBankingType(type);
      setShowBanking(true);
  };

  // --- Game Loop ---

  const startNewRound = useCallback(() => {
    setBets({ TAI: 0, XIU: 0 });
    setIsConfirmed(false);
    setLastWin(0);
    setShowBigWin(false);
    setSessionCount(prev => prev + 1);
    
    setGameState(GameState.SHAKING);
    setIsBowlOpen(false);
    setTimeLeft(0);
    playSound('shake');

    setTimeout(() => {
        const newDice = getRandomDice();
        setDice(newDice);
        setGameState(GameState.WAITING);
        setTimeLeft(TIMER_DURATION);
        
        speak("Mời đặt cược", true); 

        setCrowdBets({ 
            TAI: Math.floor(Math.random() * 5000000), 
            XIU: Math.floor(Math.random() * 5000000), 
            usersTai: Math.floor(Math.random() * 50), 
            usersXiu: Math.floor(Math.random() * 50) 
        });
    }, SHAKE_DURATION);

  }, [playSound, speak]);

  // Timer Effect
  useEffect(() => {
    if (!hasStarted) return;
    let interval: ReturnType<typeof setInterval>;
    if (gameState === GameState.WAITING) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 5 && prev > 1) playSound('tick');
          if (prev <= 1) {
            clearInterval(interval);
            setGameState(GameState.RESULT);
            speak("Ngưng đặt cược", true); 
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState, playSound, speak, hasStarted]);

  // Auto Open Logic
  useEffect(() => {
      if (!hasStarted) return;
      if (gameState === GameState.RESULT) {
          const timeout = setTimeout(() => {
              if (gameState === GameState.RESULT) revealResult();
          }, AUTO_OPEN_DELAY);
          return () => clearTimeout(timeout);
      }
  }, [gameState, hasStarted]);

  // Reveal Result
  const revealResult = () => {
    if (gameState === GameState.REVEALED) return;

    playSound('open');
    setIsBowlOpen(true);
    setGameState(GameState.REVEALED);
    
    const { total, result } = calculateResult(dice);
    
    const diceString = dice.join(', ');
    const resultString = result === 'TAI' ? 'Tài' : 'Xỉu';
    setTimeout(() => {
        speak(`${total} điểm. ${resultString}!`, true);
    }, 500);

    let winnings = 0;
    if (bets[result] > 0) {
      winnings = bets[result] * 2;
    }
    
    if (winnings > 0) {
      setLastWin(winnings);
      setBalance(prev => prev + winnings);
      
      // If win is large (> 5x lowest chip), show Big Win Popup
      if (winnings >= selectedChip * 5) {
          setTimeout(() => {
              setShowBigWin(true);
              playSound('win');
          }, 600);
      } else {
          setTimeout(() => playSound('win'), 600); 
      }
    }

    const newRecord: HistoryRecord = {
      id: sessionCount,
      result,
      total,
      dice
    };
    setHistory(prev => [newRecord, ...prev].slice(0, 100));

    setTimeout(() => {
      startNewRound();
    }, 6000); // Increased delay to enjoy the win
  };

  // Crowd Simulation
  useEffect(() => {
    if (!hasStarted) return;
    if (gameState === GameState.WAITING) {
      const interval = setInterval(() => {
         setCrowdBets(prev => ({
            TAI: prev.TAI + Math.floor(Math.random() * 2000000),
            XIU: prev.XIU + Math.floor(Math.random() * 2000000),
            usersTai: prev.usersTai + (Math.random() > 0.5 ? 1 : 0),
            usersXiu: prev.usersXiu + (Math.random() > 0.5 ? 1 : 0)
         }));
      }, 500);
      return () => clearInterval(interval);
    }
  }, [gameState, hasStarted]);

  const handleEnterGame = () => {
      setHasStarted(true);
      if (bgmRef.current) {
          bgmRef.current.play().catch(() => {});
          if (!musicEnabled) bgmRef.current.pause();
      }
      startNewRound();
  };

  const formatMoney = (amount: number) => new Intl.NumberFormat('vi-VN').format(amount);
  const formatShortMoney = (amount: number) => {
    if (amount >= 1000000) return (amount / 1000000).toFixed(1) + 'M';
    if (amount >= 1000) return (amount / 1000).toFixed(0) + 'K';
    return amount.toString();
  };

  // Identify Streaks (Current run of same result)
  const getStreak = (side: BetOption) => {
      let count = 0;
      for (let i = 0; i < history.length; i++) {
          if (history[i].result === side) count++;
          else break;
      }
      return count;
  };

  // --- WELCOME SCREEN ---
  if (!hasStarted) {
      return (
          <div className="fixed inset-0 bg-casino-table flex flex-col items-center justify-center z-[100] text-white overflow-hidden">
               <div className="particles-container">
                    {particles.map((p) => (
                        <div key={p.id} className="particle" style={{ left: p.left, width: p.size, height: p.size, animationDuration: p.animationDuration, animationDelay: p.animationDelay }}/>
                    ))}
               </div>
               
               <div className="relative z-10 flex flex-col items-center animate-float">
                   <h1 className="text-6xl md:text-8xl font-game text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-700 drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] text-center mb-4">
                       TÀI XỈU<br/>PRO 3D
                   </h1>
                   <div className="w-32 h-1 bg-yellow-500 rounded-full mb-8 shadow-[0_0_10px_#eab308]"></div>
                   
                   <button 
                      onClick={handleEnterGame}
                      className="group relative px-10 py-4 bg-gradient-to-r from-red-700 to-red-600 rounded-full shadow-[0_10px_30px_rgba(220,38,38,0.5)] overflow-hidden transition-all hover:scale-105 active:scale-95"
                   >
                       <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[200%] group-hover:animate-[shine_1s_infinite]"></div>
                       <div className="flex items-center gap-3">
                           <Play fill="white" size={24} />
                           <span className="text-2xl font-black tracking-widest">VÀO BÀN</span>
                       </div>
                   </button>
               </div>
          </div>
      );
  }

  // --- MAIN GAME ---
  return (
    <div className="fixed inset-0 bg-casino-table text-white flex flex-col font-sans overflow-hidden h-[100dvh]">
      
      {/* Visual Effects Overlays */}
      <CoinRain active={showBigWin} />
      {showBigWin && <BigWinPopup amount={lastWin} onClose={() => setShowBigWin(false)} />}
      
      {/* Banking Modal */}
      <BankingModal 
          isOpen={showBanking} 
          type={bankingType} 
          onClose={() => setShowBanking(false)}
          balance={balance}
          onDeposit={handleDeposit}
          onWithdraw={handleWithdraw}
          transactions={transactions}
      />

      {flyingChips.map(chip => (
          <FlyingChip key={chip.id} data={chip} onComplete={() => removeFlyingChip(chip.id)} />
      ))}
      
      <div className="particles-container">
        {particles.map((p) => (
            <div key={p.id} className="particle" style={{ left: p.left, width: p.size, height: p.size, animationDuration: p.animationDuration, animationDelay: p.animationDelay }}/>
        ))}
      </div>

      {/* --- HEADER --- */}
      <div className="flex flex-col z-50 shadow-2xl shrink-0">
          <div className="h-14 flex justify-between items-center px-3 bg-black/60 backdrop-blur-md border-b border-white/5 relative">
            <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-t from-yellow-600 to-yellow-300 p-0.5 shadow-lg relative">
                    <div className="w-full h-full rounded-full bg-black flex items-center justify-center overflow-hidden">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="Avatar" className="w-full h-full" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-black"></div>
                </div>
                <div className="flex flex-col">
                     <div className="flex items-center gap-2">
                        <span className="text-base font-black font-game text-yellow-400 text-glow-gold">{formatMoney(balance)}</span>
                     </div>
                     <div className="flex gap-2 mt-0.5">
                        <button 
                            onClick={() => openBanking('DEPOSIT')}
                            className="bg-green-700 hover:bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 active:scale-95 transition-all"
                        >
                            <Plus size={10} /> NẠP
                        </button>
                        <button 
                            onClick={() => openBanking('WITHDRAW')}
                            className="bg-orange-700 hover:bg-orange-600 text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 active:scale-95 transition-all"
                        >
                            <ArrowUpRight size={10} /> RÚT
                        </button>
                     </div>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <div className="hidden sm:block px-2 py-0.5 bg-gray-800 rounded text-[9px] font-mono text-gray-400">#{sessionCount}</div>
                <button onClick={() => setShowChat(!showChat)} className={`w-9 h-9 flex items-center justify-center rounded-full border border-white/10 hover:bg-gray-700 active:scale-95 transition-all ${showChat ? 'bg-blue-600 text-white' : 'bg-gray-800/80 text-gray-400'}`}>
                   {showChat ? <MessageSquare size={16} /> : <MessageSquareOff size={16} />}
                </button>
                <button onClick={() => setMusicEnabled(!musicEnabled)} className={`w-9 h-9 flex items-center justify-center rounded-full border border-white/10 hover:bg-gray-700 active:scale-95 transition-all ${musicEnabled ? 'bg-yellow-600 text-white' : 'bg-gray-800/80 text-gray-400'}`}>
                {musicEnabled ? <Music size={16} /> : <Music4 size={16} />}
                </button>
                <button onClick={() => setSoundEnabled(!soundEnabled)} className={`w-9 h-9 flex items-center justify-center rounded-full border border-white/10 hover:bg-gray-700 active:scale-95 transition-all ${soundEnabled ? 'bg-green-600 text-white' : 'bg-gray-800/80 text-gray-400'}`}>
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
            </div>
          </div>
          {/* WINNER TICKER */}
          <WinnerTicker />
      </div>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 flex flex-col items-center justify-evenly perspective-scene w-full relative">
        
        {/* FAKE CHAT - Positioned top-left of main area */}
        {showChat && <FakeChat soundEnabled={soundEnabled} playSound={playSound} />}

        {/* UPPER: 3D BOWL */}
        <div className="relative z-20 transition-transform duration-300 transform scale-[0.65] xs:scale-[0.75] md:scale-90 lg:scale-100 origin-center">
            {/* Spotlight */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-yellow-500/10 blur-[60px] rounded-full pointer-events-none mix-blend-screen"></div>

            {/* Base Plate */}
            <div className="w-[300px] h-[300px] rounded-full bg-[#111] border-[10px] border-[#2a2a2a] shadow-[0_10px_30px_rgba(0,0,0,1)] flex items-center justify-center relative overflow-hidden">
                 <div className="absolute inset-0 bg-[#1e293b] opacity-50 radial-gradient(circle, transparent 40%, black 100%)"></div>
                 
                 {/* Dice Container */}
                 <div className="relative w-48 h-40 z-10">
                    <div className="absolute top-0 left-1/2 transform -translate-x-1/2 rotate-12 drop-shadow-2xl transition-transform duration-500">
                      <Dice value={dice[0]} size={16} />
                    </div>
                    <div className="absolute bottom-2 left-0 transform -rotate-12 drop-shadow-2xl transition-transform duration-500">
                      <Dice value={dice[1]} size={16} />
                    </div>
                    <div className="absolute bottom-2 right-0 transform rotate-45 drop-shadow-2xl transition-transform duration-500">
                      <Dice value={dice[2]} size={16} />
                    </div>
                 </div>
            </div>

            <Plate isOpen={isBowlOpen} isShaking={gameState === GameState.SHAKING} canOpen={gameState === GameState.RESULT} onOpen={() => revealResult()} />
            
            {/* Status & Timer Overlay */}
            <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-full flex justify-center pointer-events-none z-50">
               {gameState === GameState.SHAKING && (
                   <div className="bg-black/60 px-4 py-2 rounded-full border border-white/20 backdrop-blur-sm animate-pulse">
                       <span className="text-yellow-400 font-bold font-game tracking-wider">ĐANG LẮC...</span>
                   </div>
               )}
               
               {gameState === GameState.WAITING && (
                 <div className={`
                    w-20 h-20 rounded-full flex items-center justify-center border-4 
                    ${timeLeft <= 5 ? 'bg-red-600 border-red-400 animate-pulse' : 'bg-black/40 border-yellow-500'}
                    transition-all duration-300 backdrop-blur-sm shadow-[0_0_20px_rgba(0,0,0,0.5)]
                 `}>
                    <span className={`text-4xl font-black font-game ${timeLeft <= 5 ? 'text-white' : 'text-yellow-400'}`}>
                      {timeLeft}
                    </span>
                 </div>
               )}
               
               {gameState === GameState.RESULT && !isBowlOpen && (
                   <div className="flex flex-col items-center animate-bounce gap-2">
                       <div className="bg-yellow-500 text-black px-4 py-1 rounded font-bold text-sm shadow-lg">HẾT GIỜ</div>
                       <span className="text-white text-xs bg-black/50 px-2 rounded">Chờ mở bát...</span>
                   </div>
               )}

               {gameState === GameState.REVEALED && (
                  <div className="flex flex-col items-center animate-bounce">
                      <div className={`
                          px-6 py-2 rounded-xl border-2 shadow-[0_0_40px_rgba(255,255,255,0.4)]
                          ${dice.reduce((a,b)=>a+b,0) > 10 ? 'bg-red-600 border-red-300' : 'bg-blue-600 border-blue-300'}
                      `}>
                          <span className="text-3xl font-black text-white font-game uppercase tracking-widest drop-shadow-md whitespace-nowrap">
                              {dice.reduce((a,b)=>a+b,0) > 10 ? 'TÀI' : 'XỈU'} <span className="text-yellow-300">{dice.reduce((a,b)=>a+b,0)}</span>
                          </span>
                      </div>
                      {/* Only show small win text if NOT Big Win (avoids clutter) */}
                      {lastWin > 0 && !showBigWin && (
                        <div className="mt-2 text-green-400 font-black text-3xl font-game drop-shadow-[0_2px_0_rgba(0,0,0,1)] animate-pulse whitespace-nowrap">
                           +{formatMoney(lastWin)}
                        </div>
                      )}
                  </div>
               )}
            </div>
        </div>

        {/* LOWER: BETTING BOARD */}
        <div className="w-full px-2 relative z-10 perspective-scene shrink-0">
            {/* Status Message / Confirm Button */}
            <div className="absolute -top-12 w-full flex justify-center z-20 pointer-events-none">
                {gameState === GameState.WAITING && (
                    <div className="pointer-events-auto">
                        {(bets.TAI === 0 && bets.XIU === 0) ? (
                            <div className="text-white/80 text-sm font-bold bg-black/50 px-4 py-1.5 rounded-full border border-white/10 backdrop-blur-md shadow-lg flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                MỜI ĐẶT CƯỢC
                            </div>
                        ) : (
                            !isConfirmed ? (
                                <button 
                                    onClick={handleConfirm}
                                    className="group relative bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white font-bold text-sm px-6 py-1.5 rounded-full border-b-4 border-green-800 active:border-b-0 active:translate-y-1 transition-all shadow-lg flex items-center gap-2"
                                >
                                    <span>XÁC NHẬN</span>
                                    <Check size={14} className="group-hover:scale-125 transition-transform" />
                                </button>
                            ) : (
                                <div className="text-green-400 font-bold text-sm bg-black/60 px-4 py-1.5 rounded-full border border-green-500/30 backdrop-blur-md shadow-lg flex items-center gap-2">
                                    <Check size={14} />
                                    ĐÃ CƯỢC
                                </div>
                            )
                        )}
                    </div>
                )}
            </div>

            <div className={`tilt-board flex justify-center gap-3 md:gap-8 items-center transition-opacity duration-300 ${gameState === GameState.WAITING ? 'opacity-100' : 'opacity-80'}`}>
                
                {/* TAI SQUARE */}
                <div onClick={() => handlePlaceBet('TAI')} className="group relative">
                    {/* Winning Shockwave */}
                    {gameState === GameState.REVEALED && dice.reduce((a,b)=>a+b, 0) > 10 && (
                         <div className="absolute -inset-10 rounded-full border-4 border-white animate-shockwave pointer-events-none z-40"></div>
                    )}
                    {/* Winning Glow */}
                    {gameState === GameState.REVEALED && dice.reduce((a,b)=>a+b, 0) > 10 && (
                        <div className="absolute -inset-4 rounded-3xl border-4 border-yellow-400 blur-sm animate-pulse z-30 pointer-events-none"></div>
                    )}
                    
                    {/* Streak Indicator */}
                    {getStreak('TAI') >= 3 && (
                        <div className="absolute -top-4 -left-2 z-30 flex items-center gap-1 bg-red-600 rounded-full px-2 py-0.5 border border-yellow-400 animate-bounce">
                            <Flame size={12} fill="yellow" className="text-yellow-400" />
                            <span className="text-[10px] font-bold">HOT {getStreak('TAI')}</span>
                        </div>
                    )}

                    <div className={`
                        absolute inset-0 rounded-3xl translate-y-2 bg-[#3f0000]
                        ${gameState === GameState.WAITING ? 'shadow-[0_15px_30px_rgba(0,0,0,0.8)]' : ''}
                    `}></div>
                    
                    {/* Active Glow */}
                    <div className={`
                        absolute -inset-1 rounded-3xl blur-md transition-opacity duration-300
                        ${bets.TAI > 0 ? 'bg-red-500 opacity-100' : 'bg-red-500 opacity-0 group-hover:opacity-40'}
                    `}></div>

                    {/* Main Button Surface */}
                    <div className={`
                        relative w-[45vw] h-[45vw] max-w-[240px] max-h-[240px]
                        rounded-3xl border-t border-red-400/50
                        bg-gradient-to-b from-[#8B0000] via-[#500000] to-[#2b0000]
                        p-3 flex flex-col items-center justify-between overflow-hidden
                        transition-transform duration-100 active:translate-y-2
                        ${gameState === GameState.WAITING ? 'cursor-pointer' : 'cursor-not-allowed grayscale-[0.3]'}
                        ${dice.reduce((a,b)=>a+b, 0) > 10 && gameState === GameState.REVEALED ? 'brightness-125 saturate-150' : ''}
                    `}>
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,100,100,0.2),transparent_70%)] pointer-events-none"></div>
                        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] pointer-events-none"></div>

                        {/* Corner Ornaments */}
                        <div className="absolute top-1 left-1 opacity-30 text-yellow-500"><CornerOrnament /></div>
                        <div className="absolute top-1 right-1 opacity-30 text-yellow-500 rotate-90"><CornerOrnament /></div>
                        <div className="absolute bottom-1 right-1 opacity-30 text-yellow-500 rotate-180"><CornerOrnament /></div>
                        <div className="absolute bottom-1 left-1 opacity-30 text-yellow-500 -rotate-90"><CornerOrnament /></div>

                        <div className="w-full flex justify-between z-10 px-1">
                             <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-[9px] text-red-200 border border-white/5">
                                <Users size={10} /> {crowdBets.usersTai}
                             </div>
                             <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-[9px] text-yellow-200 border border-white/5">
                                <DollarSign size={10} /> {formatShortMoney(crowdBets.TAI)}
                             </div>
                        </div>

                        <div className="z-10 flex flex-col items-center justify-center flex-1">
                             <h2 className="text-6xl sm:text-7xl font-black font-game text-transparent bg-clip-text bg-gradient-to-b from-[#fff5d9] via-[#fcd34d] to-[#ef4444] drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] transform scale-y-90">TÀI</h2>
                             <span className="text-[10px] sm:text-xs font-bold text-red-300 tracking-[0.5em] uppercase border-t border-red-500/50 pt-1 mt-1">11 • 18</span>
                        </div>

                        <div className={`
                            z-10 w-full py-1.5 rounded-lg flex justify-center mt-1 border
                            ${bets.TAI > 0 
                                ? 'bg-gradient-to-r from-red-700 to-red-600 border-red-400 text-white shadow-[0_2px_5px_rgba(0,0,0,0.5)]' 
                                : 'bg-black/40 border-white/10 text-white/30'}
                        `}>
                             <span className="font-bold text-xs sm:text-sm tracking-wide">
                                 {bets.TAI > 0 ? formatMoney(bets.TAI) : 'ĐẶT CƯỢC'}
                             </span>
                        </div>
                    </div>
                </div>

                {/* XIU SQUARE */}
                <div onClick={() => handlePlaceBet('XIU')} className="group relative">
                    {/* Winning Shockwave */}
                    {gameState === GameState.REVEALED && dice.reduce((a,b)=>a+b, 0) <= 10 && (
                         <div className="absolute -inset-10 rounded-full border-4 border-white animate-shockwave pointer-events-none z-40"></div>
                    )}
                    {/* Winning Glow */}
                    {gameState === GameState.REVEALED && dice.reduce((a,b)=>a+b, 0) <= 10 && (
                        <div className="absolute -inset-4 rounded-3xl border-4 border-yellow-400 blur-sm animate-pulse z-30 pointer-events-none"></div>
                    )}
                    
                    {/* Streak Indicator */}
                    {getStreak('XIU') >= 3 && (
                        <div className="absolute -top-4 -right-2 z-30 flex items-center gap-1 bg-blue-600 rounded-full px-2 py-0.5 border border-cyan-400 animate-bounce">
                            <Flame size={12} fill="cyan" className="text-cyan-200" />
                            <span className="text-[10px] font-bold">HOT {getStreak('XIU')}</span>
                        </div>
                    )}

                    <div className={`
                        absolute inset-0 rounded-3xl translate-y-2 bg-[#00003f]
                        ${gameState === GameState.WAITING ? 'shadow-[0_15px_30px_rgba(0,0,0,0.8)]' : ''}
                    `}></div>
                    
                    <div className={`
                        absolute -inset-1 rounded-3xl blur-md transition-opacity duration-300
                        ${bets.XIU > 0 ? 'bg-blue-500 opacity-100' : 'bg-blue-500 opacity-0 group-hover:opacity-40'}
                    `}></div>

                    {/* Main Button Surface */}
                    <div className={`
                        relative w-[45vw] h-[45vw] max-w-[240px] max-h-[240px]
                        rounded-3xl border-t border-blue-400/50
                        bg-gradient-to-b from-[#00008B] via-[#000050] to-[#00002b]
                        p-3 flex flex-col items-center justify-between overflow-hidden
                        transition-transform duration-100 active:translate-y-2
                        ${gameState === GameState.WAITING ? 'cursor-pointer' : 'cursor-not-allowed grayscale-[0.3]'}
                         ${dice.reduce((a,b)=>a+b, 0) <= 10 && gameState === GameState.REVEALED ? 'brightness-125 saturate-150' : ''}
                    `}>
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(100,200,255,0.2),transparent_70%)] pointer-events-none"></div>
                        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] pointer-events-none"></div>

                        <div className="absolute top-1 left-1 opacity-30 text-cyan-500"><CornerOrnament /></div>
                        <div className="absolute top-1 right-1 opacity-30 text-cyan-500 rotate-90"><CornerOrnament /></div>
                        <div className="absolute bottom-1 right-1 opacity-30 text-cyan-500 rotate-180"><CornerOrnament /></div>
                        <div className="absolute bottom-1 left-1 opacity-30 text-cyan-500 -rotate-90"><CornerOrnament /></div>

                        <div className="w-full flex justify-between z-10 px-1">
                             <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-[9px] text-blue-200 border border-white/5">
                                <Users size={10} /> {crowdBets.usersXiu}
                             </div>
                             <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-[9px] text-cyan-200 border border-white/5">
                                <DollarSign size={10} /> {formatShortMoney(crowdBets.XIU)}
                             </div>
                        </div>

                        <div className="z-10 flex flex-col items-center justify-center flex-1">
                             <h2 className="text-6xl sm:text-7xl font-black font-game text-transparent bg-clip-text bg-gradient-to-b from-[#e0f2fe] via-[#7dd3fc] to-[#2563eb] drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] transform scale-y-90">XỈU</h2>
                             <span className="text-[10px] sm:text-xs font-bold text-blue-300 tracking-[0.5em] uppercase border-t border-blue-500/50 pt-1 mt-1">3 • 10</span>
                        </div>

                        <div className={`
                            z-10 w-full py-1.5 rounded-lg flex justify-center mt-1 border
                            ${bets.XIU > 0 
                                ? 'bg-gradient-to-r from-blue-700 to-blue-600 border-blue-400 text-white shadow-[0_2px_5px_rgba(0,0,0,0.5)]' 
                                : 'bg-black/40 border-white/10 text-white/30'}
                        `}>
                             <span className="font-bold text-xs sm:text-sm tracking-wide">
                                 {bets.XIU > 0 ? formatMoney(bets.XIU) : 'ĐẶT CƯỢC'}
                             </span>
                        </div>
                    </div>
                </div>

            </div>
        </div>

      </main>

      {/* --- FOOTER --- */}
      <footer className="w-full bg-[#0a0a0a] border-t-2 border-[#333] py-2 z-40 flex flex-col gap-2 shadow-[0_-10px_40px_rgba(0,0,0,0.8)] shrink-0">
         
         {/* HISTORY GRID */}
         <div className="w-full px-2 mb-2 flex justify-center">
             <div className="bg-[#1a1a1a] p-1 rounded border border-[#333] shadow-inner">
                 <div className="grid grid-rows-5 grid-flow-col gap-[1px] bg-[#333] border border-[#333]">
                     {Array.from({ length: 100 }).map((_, i) => {
                         const record = history[99 - i];
                         return (
                             <div key={i} className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 bg-black flex items-center justify-center">
                                 {record && (
                                     <div className={`
                                         w-[80%] h-[80%] rounded-full flex items-center justify-center text-[6px] sm:text-[8px] font-bold text-white shadow-sm
                                         ${record.result === 'TAI' ? 'bg-gradient-to-br from-red-500 to-red-700' : 'bg-gradient-to-br from-blue-500 to-blue-700'}
                                         ${(99 - i) === 0 ? 'animate-pulse ring-1 ring-white' : ''}
                                     `}>
                                         {record.result === 'TAI' ? 'T' : 'X'}
                                     </div>
                                 )}
                             </div>
                         );
                     })}
                 </div>
             </div>
         </div>

         {/* CHIP SELECTOR */}
         <div className="w-full flex items-center justify-center gap-2 px-1">
             <button 
                onClick={() => setBets({TAI: 0, XIU: 0})}
                disabled={gameState !== GameState.WAITING}
                className="w-10 h-10 rounded-full bg-gray-800 border border-gray-600 flex flex-col items-center justify-center text-gray-400 active:bg-red-900 active:border-red-500 active:text-white transition-colors disabled:opacity-50"
             >
                <RefreshCw size={14} />
             </button>

             <div className="flex gap-2 overflow-x-auto scrollbar-hide px-2 py-1">
                {CHIP_VALUES.map((val) => (
                    <button
                        key={val}
                        onClick={() => setSelectedChip(val)}
                        className={`
                            relative w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center 
                            transition-transform active:scale-90
                            ${selectedChip === val ? '-translate-y-1 shadow-[0_5px_15px_rgba(0,0,0,0.8)] z-10 opacity-100' : 'opacity-60 hover:opacity-100'}
                        `}
                    >
                        <div className={`
                            w-full h-full rounded-full border-[3px] border-dashed border-white/40 shadow-inner flex items-center justify-center
                            ${val >= 500000 ? 'bg-purple-600' : val >= 100000 ? 'bg-orange-600' : val >= 50000 ? 'bg-blue-600' : val >= 10000 ? 'bg-red-600' : 'bg-slate-600'}
                        `}>
                            <div className="w-[70%] h-[70%] rounded-full bg-white/10 flex items-center justify-center border border-white/20">
                                <span className="text-[9px] sm:text-[10px] font-black text-white drop-shadow-md">
                                    {val >= 1000 ? (val/1000) + 'K' : val}
                                </span>
                            </div>
                        </div>
                    </button>
                ))}
             </div>
         </div>
      </footer>
    </div>
  );
};

export default App;