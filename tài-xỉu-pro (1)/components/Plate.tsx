import React, { useState, useRef, useEffect } from 'react';

interface PlateProps {
  isOpen: boolean;
  isShaking: boolean;
  onOpen?: () => void;
  canOpen: boolean;
}

export const Plate: React.FC<PlateProps> = ({ isOpen, isShaking, onOpen, canOpen }) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const startPos = useRef({ x: 0, y: 0 });
  const plateRef = useRef<HTMLDivElement>(null);

  // Reset offset when bowl closes or fully opens programmatically
  useEffect(() => {
    if (isOpen || !canOpen) {
      setOffset({ x: 0, y: 0 });
      setIsDragging(false);
    }
  }, [isOpen, canOpen]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!canOpen || isOpen) return;
    e.preventDefault();
    setIsDragging(true);
    startPos.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    const newX = e.clientX - startPos.current.x;
    const newY = e.clientY - startPos.current.y;
    setOffset({ x: newX, y: newY });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);

    // Calculate distance moved from center
    const distance = Math.sqrt(offset.x * offset.x + offset.y * offset.y);
    
    // Threshold to consider "Opened" (e.g., 150px)
    if (distance > 150) {
      onOpen && onOpen();
    } else {
      // Snap back if released early (The "Nặn" tension effect)
      setOffset({ x: 0, y: 0 });
    }
  };

  // Calculate transform style based on state
  const getTransform = () => {
    if (isOpen) return 'translate3d(0, -150%, 0) rotateX(40deg)';
    if (isDragging || (offset.x !== 0 || offset.y !== 0)) {
        return `translate3d(${offset.x}px, ${offset.y}px, 0) rotateX(${offset.y * 0.05}deg) rotateY(${offset.x * 0.05}deg)`;
    }
    return 'translate3d(0, 0, 0) rotateX(0deg)';
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none" style={{ perspective: '1000px' }}>
      
      {/* SHADOW - Dynamic based on state */}
      <div 
        className={`
            absolute w-64 h-64 rounded-full bg-black/60 blur-xl transition-all duration-500
            ${isOpen ? 'opacity-0 scale-50' : 'opacity-100 scale-100'}
            ${isOpen ? 'translate-y-20' : 'translate-y-4'}
        `}
      ></div>

      {/* THE BOWL (LID) */}
      <div 
        ref={plateRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`
          relative w-72 h-72 rounded-full 
          flex items-center justify-center
          ${isDragging ? 'cursor-grabbing' : ''}
          ${!isDragging && !isOpen && !isShaking ? 'transition-transform duration-500 cubic-bezier(0.2, 0.8, 0.2, 1)' : ''} 
          ${isOpen ? 'opacity-0 pointer-events-none transition-all duration-700' : 'opacity-100'}
          ${isShaking ? 'animate-shake' : ''}
          ${canOpen && !isDragging && !isOpen ? 'cursor-grab animate-float' : ''}
          pointer-events-auto touch-none select-none
        `}
        style={{
          transform: isShaking ? undefined : getTransform(),
          // Realistic ceramic gradient
          background: 'radial-gradient(circle at 30% 30%, #ffffff 0%, #d4d4d4 20%, #888888 60%, #444444 100%)',
          boxShadow: 'inset 0 -10px 20px rgba(0,0,0,0.5), 0 20px 40px rgba(0,0,0,0.6)'
        }}
      >
        {/* Decorative Rim */}
        <div className="absolute inset-1 rounded-full border-4 border-[#b8860b] opacity-60 pointer-events-none"></div>
        <div className="absolute inset-3 rounded-full border border-white/30 pointer-events-none"></div>

        {/* Dragon/Phoenix Pattern */}
        <div className="absolute inset-0 rounded-full opacity-30 mix-blend-multiply overflow-hidden pointer-events-none">
             <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')]"></div>
        </div>

        {/* 3D Handle */}
        <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-[#ffd700] via-[#b8860b] to-[#553300] shadow-[0_5px_10px_rgba(0,0,0,0.5),0_0_0_4px_#333] flex items-center justify-center z-10 pointer-events-none">
           <div className="w-12 h-12 rounded-full border border-yellow-200/40 bg-gradient-to-b from-white/20 to-transparent"></div>
        </div>
        
        {/* Reflection Glare */}
        <div className="absolute top-10 left-10 w-24 h-16 bg-white/30 blur-xl rounded-full rotate-[-45deg] pointer-events-none"></div>

        {/* Label */}
        <div className="absolute bottom-10 font-serif-display font-bold text-[#4a0404] text-lg tracking-widest opacity-60 drop-shadow-sm pointer-events-none">
            PHÚ QUÝ
        </div>

        {/* "Click Me" / "Drag Me" Hint */}
        {!isOpen && canOpen && !isShaking && !isDragging && (
           <div className="absolute -right-16 top-1/2 -translate-y-1/2 animate-pulse flex flex-col items-center pointer-events-none">
              <span className="text-yellow-400 font-bold text-sm bg-black/50 px-2 rounded mb-1 whitespace-nowrap">KÉO ĐỂ NẶN</span>
              <div className="w-8 h-8 rounded-full border-2 border-yellow-400 flex items-center justify-center">
                  <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
              </div>
           </div>
        )}
      </div>
    </div>
  );
};