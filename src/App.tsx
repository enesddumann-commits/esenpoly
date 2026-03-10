/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Dice5, 
  User, 
  Home, 
  Building2, 
  Coins, 
  Gavel, 
  ShieldAlert, 
  Car, 
  Train, 
  Zap, 
  Droplets,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trophy
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { BOARD_SQUARES, CHANCE_CARDS, CHEST_CARDS } from './constants';
import { Player, Square, Card, TradeProposal } from './types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

interface PlayerTokenProps {
  color: string;
  index: number;
  totalPlayers: number;
  key?: React.Key;
}

const PlayerToken = ({ color, index, totalPlayers }: PlayerTokenProps) => {
  const offset = (index - (totalPlayers - 1) / 2) * 12;
  return (
    <motion.div
      layoutId={`player-${index}`}
      className={`w-6 h-6 rounded-full border-2 border-white shadow-lg flex items-center justify-center ${color}`}
      style={{ x: offset }}
      initial={false}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <User className="w-4 h-4 text-white" />
    </motion.div>
  );
};

const SquareComponent = ({ square, playersOnSquare, side, owner }: { square: Square, playersOnSquare: Player[], side: 'top' | 'bottom' | 'left' | 'right', owner?: Player }) => {
  const isCorner = square.type === 'corner';
  
  const getOrientationClass = () => {
    if (isCorner) return 'flex-col';
    if (side === 'top') return 'flex-col-reverse';
    if (side === 'bottom') return 'flex-col';
    if (side === 'left') return 'flex-row-reverse';
    if (side === 'right') return 'flex-row';
    return 'flex-col';
  };

  const getColorBandClass = () => {
    if (side === 'top' || side === 'bottom' || isCorner) return 'h-1/4 w-full';
    return 'w-1/4 h-full';
  };

  return (
    <div className={`relative border border-black/20 flex ${getOrientationClass()} w-full h-full ${isCorner ? 'bg-stone-100' : 'bg-white'} overflow-hidden`}>
      {square.color && (
        <div className={`${getColorBandClass()} ${square.color} ${side === 'top' ? 'border-t' : side === 'bottom' ? 'border-b' : side === 'left' ? 'border-l' : 'border-r'} border-black/10 flex items-center justify-center gap-0.5`}>
          {owner && owner.properties.find(p => p.id === square.id)?.level !== undefined && (
            <>
              {owner.properties.find(p => p.id === square.id)!.level === 5 ? (
                <Building2 className="w-3 h-3 text-white fill-white" />
              ) : (
                Array.from({ length: owner.properties.find(p => p.id === square.id)!.level }).map((_, i) => (
                  <Home key={i} className="w-2 h-2 text-white fill-white" />
                ))
              )}
            </>
          )}
        </div>
      )}
      
      {/* Ownership Indicator */}
      {owner && (
        <div className={`absolute inset-0 border-4 ${owner.color.replace('bg-', 'border-')} pointer-events-none z-10 opacity-60`} />
      )}

      <div className="flex-1 flex flex-col items-center justify-center p-0.5 text-center overflow-hidden">
        <span className="text-[7px] font-black leading-tight mb-0.5 line-clamp-2">{square.name}</span>
        
        {square.type === 'railroad' && <Train className="w-6 h-6 text-stone-600" />}
        {square.type === 'utility' && (square.name.includes('HAMİDİYE') ? <Droplets className="w-6 h-6 text-blue-500" /> : <Zap className="w-6 h-6 text-yellow-500" />)}
        {square.type === 'tax' && <Coins className="w-6 h-6 text-amber-600" />}
        {square.type === 'chance' && <Zap className="w-6 h-6 text-orange-500" />}
        {square.type === 'chest' && <ImageIcon className="w-6 h-6 text-blue-500" />}
        {square.name === 'KIRAÇ POLİS MERKEZİ' && <Gavel className="w-8 h-8 text-stone-800" />}
        {square.name === 'EVİN' && <Home className="w-8 h-8 text-green-600" />}
        {square.name.includes('POLİS') && <ShieldAlert className="w-8 h-8 text-red-600" />}
        {square.name === 'BAŞLANGIÇ' && <RefreshCw className="w-8 h-8 text-blue-600" />}
        
        {square.price && (
          <span className="text-[8px] font-mono mt-auto">{square.price} TL</span>
        )}
      </div>

      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {playersOnSquare.map((p, i) => (
          <PlayerToken key={p.id} color={p.color} index={p.id} totalPlayers={playersOnSquare.length} />
        ))}
      </div>
    </div>
  );
};

export default function App() {
  const [gameStarted, setGameStarted] = useState(false);
  const [playerCount, setPlayerCount] = useState(2);
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [dice, setDice] = useState<[number, number]>([1, 1]);
  const [isRolling, setIsRolling] = useState(false);
  const [message, setMessage] = useState('ESENPOLY\'e Hoş Geldiniz!');
  const [boardImage, setBoardImage] = useState<string | null>('https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&q=80&w=1920');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [isManagementOpen, setIsManagementOpen] = useState(false);
  const [isNamingModalOpen, setIsNamingModalOpen] = useState(false);
  const [customNames, setCustomNames] = useState<string[]>(['Oyuncu 1', 'Oyuncu 2', 'Oyuncu 3', 'Oyuncu 4', 'Oyuncu 5', 'Oyuncu 6']);
  const [debt, setDebt] = useState<{ amount: number; to: number | 'bank' } | null>(null);
  const [activeCards, setActiveCards] = useState<Card[]>([]);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [revealedCard, setRevealedCard] = useState<Card | null>(null);
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [activeTrade, setActiveTrade] = useState<TradeProposal | null>(null);
  const [tradeTargetId, setTradeTargetId] = useState<number | null>(null);
  const [availableJailCardIds, setAvailableJailCardIds] = useState<number[]>([5, 55, 33]);
  const [isDeterminingOrder, setIsDeterminingOrder] = useState(false);
  const [orderRolls, setOrderRolls] = useState<{ playerId: number; roll: number; name: string; color: string }[]>([]);
  const [isJailModalOpen, setIsJailModalOpen] = useState(false);
  const [jailRolls, setJailRolls] = useState<[number, number][]>([]);

  const playerColors = [
    'bg-red-500',
    'bg-blue-500',
    'bg-green-500',
    'bg-yellow-500',
    'bg-purple-500',
    'bg-orange-500',
  ];

  useEffect(() => {
    if (gameStarted && players.length > 0 && players.every(p => p.isInJail)) {
      setMessage("BÜTÜN OYUNCULAR HAPİSTE! Herkes ZAFER'e gönderildi ve serbest bırakıldı!");
      setPlayers(prev => prev.map(p => ({ ...p, position: 11, isInJail: false, jailTurns: 0 })));
    }
  }, [players, gameStarted]);

  const startGame = () => {
    const initialPlayers = Array.from({ length: playerCount }, (_, i) => ({
      id: i,
      name: customNames[i] || `Oyuncu ${i + 1}`,
      color: playerColors[i],
      position: 0,
      money: 1500,
      properties: [],
      getOutOfJailCards: 0,
      nextPurchaseDiscount: 0,
      nextRentSubsidy: 0,
      skipNextTurn: false,
      isInJail: false,
      jailTurns: 0,
    }));
    setPlayers(initialPlayers);
    setIsDeterminingOrder(true);
    setOrderRolls([]);
  };

  const finalizeOrder = (rolls: { playerId: number; roll: number; name: string; color: string }[]) => {
    const sortedRolls = [...rolls].sort((a, b) => b.roll - a.roll);
    
    // Re-map players based on sorted order
    const newPlayers = sortedRolls.map((roll, index) => {
      const originalPlayer = players.find(p => p.id === roll.playerId)!;
      return {
        ...originalPlayer,
        id: index, // New ID based on turn order
      };
    });

    setPlayers(newPlayers);
    setIsDeterminingOrder(false);
    setGameStarted(true);
    setCurrentPlayerIndex(0);
    setMessage(`Oyun Başlıyor! İlk sıra ${newPlayers[0].name} oyuncusunda.`);
  };

  const handleLandedSquare = useCallback((player: Player, square: Square) => {
    if (square.type === 'property' || square.type === 'railroad' || square.type === 'utility') {
      const owner = players.find(p => p.properties.some(prop => prop.id === square.id));
      if (owner && owner.id !== player.id) {
        const propData = owner.properties.find(prop => prop.id === square.id)!;
        let rent = 0;
        
        if (square.type === 'railroad') {
          const ownedRailroads = owner.properties.filter(p => {
            const s = BOARD_SQUARES.find(sq => sq.id === p.id);
            return s?.type === 'railroad';
          }).length;
          rent = ownedRailroads * 50;
        } else if (square.type === 'utility') {
          const ownedUtilities = owner.properties.filter(p => {
            const s = BOARD_SQUARES.find(sq => sq.id === p.id);
            return s?.type === 'utility';
          }).length;
          const multiplier = ownedUtilities === 2 ? 12 : 6;
          rent = (dice[0] + dice[1]) * multiplier;
        } else {
          const baseRent = square.rent || (square.price ? Math.floor(square.price * 0.1) : 10);
          let increment = 0;
          const color = square.color || '';
          
          if (color === 'bg-amber-900' || color === 'bg-sky-400') increment = 50;
          else if (color === 'bg-pink-500' || color === 'bg-orange-500') increment = 100;
          else if (color === 'bg-red-600' || color === 'bg-yellow-400') increment = 150;
          else if (color === 'bg-green-600' || color === 'bg-blue-700') increment = 200;
          
          rent = propData.level === 0 ? baseRent : propData.level * increment;
        }

        // Apply rent subsidy
        const subsidy = Math.min(rent, player.nextRentSubsidy);
        const finalRent = rent - subsidy;

        if (player.money < finalRent) {
          setDebt({ amount: finalRent, to: owner.id });
          setMessage(`${owner.name} oyuncusuna ${finalRent} TL kira borcunuz var!${subsidy > 0 ? ` (${subsidy} TL banka tarafından karşılandı)` : ''}`);
        } else {
          setMessage(`${owner.name} oyuncusuna ${finalRent} TL kira ödendi!${subsidy > 0 ? ` (${subsidy} TL banka tarafından karşılandı)` : ''}`);
          setPlayers(prev => prev.map((p, i) => {
            if (i === player.id) return { ...p, money: p.money - finalRent, nextRentSubsidy: Math.max(0, p.nextRentSubsidy - subsidy) };
            if (i === owner.id) return { ...p, money: p.money + finalRent };
            return p;
          }));
          setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
        }
      } else if (!owner && square.price) {
        setSelectedSquare(square);
        setMessage(`${square.name} için satın alma seçeneklerini inceleyin.`);
      } else {
        setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
      }
    } else if (square.type === 'tax') {
      const tax = 100;
      if (player.money < tax) {
        setDebt({ amount: tax, to: 'bank' });
        setMessage(`Banka'ya ${tax} TL vergi borcunuz var!`);
      } else {
        setPlayers(prev => prev.map((p, i) => 
          i === player.id ? { ...p, money: p.money - tax } : p
        ));
        setMessage(`${tax} TL vergi ödendi!`);
        setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
      }
    } else if (square.type === 'chance' || square.type === 'chest') {
      const allCards = square.type === 'chance' ? CHANCE_CARDS : CHEST_CARDS;
      const jailCardIds = [5, 55, 33];
      
      // Filter out jail cards that are NOT in the available pool
      const availableCards = allCards.filter(c => {
        if (jailCardIds.includes(c.id)) {
          return availableJailCardIds.includes(c.id);
        }
        return true;
      });

      const shuffled = [...availableCards].sort(() => 0.5 - Math.random());
      setActiveCards(shuffled.slice(0, 3));
      setIsCardModalOpen(true);
      setMessage(`${square.name} karesine geldin! Bir kart seç.`);
    } else if (square.position === 30 || player.isInJail) {
      // Go to jail
      if (square.position === 30) {
        setPlayers(prev => prev.map((p, i) => 
          i === player.id ? { ...p, position: 10, isInJail: true } : p
        ));
        setMessage("Kıraç Polis Merkezi'ne gönderildin!");
      }
      setIsJailModalOpen(true);
      setJailRolls([]);
      // Don't advance turn yet, let them try to get out
    } else {
      setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
    }
  }, [players, currentPlayerIndex]);

  const handleCardSelect = (card: Card) => {
    setRevealedCard(card);
  };

  const applyCardAction = () => {
    if (!revealedCard) return;
    
    const card = revealedCard;
    setRevealedCard(null);
    setIsCardModalOpen(false);
    
    const currentPlayer = players[currentPlayerIndex];
    const { updatedPlayer, updatedPlayers, message: cardMessage, move, forceDebt } = card.action(currentPlayer, players);
    
    // If it's a jail card, remove from available pool
    if ([5, 55, 33].includes(card.id)) {
      setAvailableJailCardIds(prev => prev.filter(id => id !== card.id));
    }

    setMessage(cardMessage);

    // Handle passing GO for card moves
    let finalUpdatedPlayer = { ...updatedPlayer };
    if (move !== undefined) {
      // Special case for "Go to jail" card: skip GO money
      const isGoToJailCard = card.id === 9;
      if (!isGoToJailCard && move < currentPlayer.position && move !== 10) {
        finalUpdatedPlayer.money += 150;
      }
    }

    if (forceDebt !== undefined && finalUpdatedPlayer.money < 0) {
      // Handle debt if card caused negative balance
      const debtAmount = Math.abs(finalUpdatedPlayer.money);
      setDebt({ amount: debtAmount, to: 'bank' });
      setPlayers(prev => (updatedPlayers || prev).map((p, i) => 
        i === currentPlayerIndex ? { ...finalUpdatedPlayer, money: 0 } : p
      ));
      // Don't advance turn yet, player must settle debt
    } else {
      if (move !== undefined) {
        const landedSquare = BOARD_SQUARES.find(s => s.position === move)!;
        setPlayers(prev => (updatedPlayers || prev).map((p, i) => 
          i === currentPlayerIndex ? { ...finalUpdatedPlayer, position: move } : p
        ));
        // Handle landing on the new square
        setTimeout(() => {
          handleLandedSquare({ ...finalUpdatedPlayer, position: move }, landedSquare);
        }, 500);
      } else {
        setPlayers(prev => updatedPlayers || prev.map((p, i) => i === currentPlayerIndex ? finalUpdatedPlayer : p));
        setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
      }
    }
  };

  const rollDice = useCallback(async () => {
    if (isRolling || !!selectedSquare || !!debt || isCardModalOpen) return;
    
    const currentPlayer = players[currentPlayerIndex];
    
    // Handle skip turn
    if (currentPlayer.skipNextTurn) {
      setPlayers(prev => prev.map((p, i) => i === currentPlayerIndex ? { ...p, skipNextTurn: false } : p));
      setMessage(`${currentPlayer.name} yorgun olduğu için bu turu pas geçiyor.`);
      setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
      return;
    }

    // Handle jail
    if (currentPlayer.isInJail) {
      setIsJailModalOpen(true);
      setJailRolls([]);
      return;
    }

    setIsRolling(true);
    setMessage('Zarlar atılıyor...');

    await new Promise(resolve => setTimeout(resolve, 1000));

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    setDice([d1, d2]);
    setIsRolling(false);

    const total = d1 + d2;
    let newPosition = (currentPlayer.position + total) % 40;
    
    // Handle passing GO
    if (newPosition < currentPlayer.position) {
      setPlayers(prev => prev.map((p, i) => 
        i === currentPlayerIndex ? { ...p, money: p.money + 150 } : p
      ));
      setMessage(`${currentPlayer.name} başlangıçtan geçti ve 150 TL aldı.`);
    }

    const landedSquare = BOARD_SQUARES.find(s => s.position === newPosition)!;

    setMessage(`${currentPlayer.name} ${total} attı ve ${landedSquare.name} karesine geldi.`);

    setPlayers(prev => prev.map((p, i) => 
      i === currentPlayerIndex ? { ...p, position: newPosition } : p
    ));

    setTimeout(() => {
      handleLandedSquare({ ...currentPlayer, position: newPosition }, landedSquare);
    }, 500);
  }, [isRolling, players, currentPlayerIndex, handleLandedSquare, selectedSquare, debt, isCardModalOpen]);

  const buyProperty = (square: Square, levelPrice: number, levelName: string, levelIndex: number) => {
    const currentPlayer = players[currentPlayerIndex];
    
    // Apply discount
    const discount = Math.min(levelPrice, currentPlayer.nextPurchaseDiscount);
    const finalPrice = levelPrice - discount;

    if (currentPlayer.money < finalPrice) {
      setMessage('Yetersiz bakiye!');
      return;
    }

    setPlayers(prev => prev.map((p, i) => 
      i === currentPlayerIndex ? { 
        ...p, 
        money: p.money - finalPrice, 
        nextPurchaseDiscount: Math.max(0, p.nextPurchaseDiscount - discount),
        properties: [...p.properties, { id: square.id, level: levelIndex }] 
      } : p
    ));
    
    setMessage(`${square.name} (${levelName}) satın alındı!${discount > 0 ? ` (${discount} TL indirim uygulandı)` : ''}`);
    setSelectedSquare(null);
    setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
  };

  const useJailCard = () => {
    const currentPlayer = players[currentPlayerIndex];
    if (currentPlayer.getOutOfJailCards <= 0) return;

    setPlayers(prev => prev.map((p, i) => 
      i === currentPlayerIndex ? { ...p, isInJail: false, jailTurns: 0, getOutOfJailCards: p.getOutOfJailCards - 1, position: 11 } : p
    ));
    
    setMessage(`${currentPlayer.name} hapisten çıkış kartını kullandı ve ZAFER'e gitti!`);
    setIsJailModalOpen(false);
    setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
  };

  const payJailFine = () => {
    const currentPlayer = players[currentPlayerIndex];
    if (currentPlayer.money < 50) {
      setDebt({ amount: 50, to: 'bank' });
      setPlayers(prev => prev.map((p, i) => 
        i === currentPlayerIndex ? { ...p, money: 0, isInJail: false, jailTurns: 0, position: 11 } : p
      ));
    } else {
      setPlayers(prev => prev.map((p, i) => 
        i === currentPlayerIndex ? { ...p, money: p.money - 50, isInJail: false, jailTurns: 0, position: 11 } : p
      ));
    }
    
    setMessage(`${currentPlayer.name} 50 TL ödeyerek hapisten çıktı ve ZAFER'e gitti!`);
    setIsJailModalOpen(false);
    setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
  };

  const rollJailDice = async () => {
    if (jailRolls.length >= 3) return;
    
    setIsRolling(true);
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    
    await new Promise(resolve => setTimeout(resolve, 800));
    setDice([d1, d2]);
    setJailRolls(prev => [...prev, [d1, d2]]);
    setIsRolling(false);

    if (d1 === d2) {
      setMessage(`ÇİFT ATTIN! (${d1}-${d2}) Hapishaneden çıktın ve ZAFER'e ışınlandın!`);
      setPlayers(prev => prev.map((p, i) => 
        i === currentPlayerIndex ? { ...p, position: 11, isInJail: false, jailTurns: 0 } : p
      ));
      setIsJailModalOpen(false);
      setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
    } else if (jailRolls.length + 1 >= 3) {
      // Failed all 3 attempts
      setMessage("3 denemede de çift atamadın! 50 TL ödemek zorundasın.");
      // We don't close modal yet, let them see the result and then pay
    }
  };

  const skipPurchase = () => {
    setSelectedSquare(null);
    setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
    setMessage('Satın alma pas geçildi.');
  };

  const upgradeProperty = (squareId: number) => {
    const currentPlayer = players[currentPlayerIndex];
    const property = currentPlayer.properties.find(p => p.id === squareId);
    if (!property || property.level >= 5) return;

    const square = BOARD_SQUARES.find(s => s.id === squareId)!;
    if (square.type === 'railroad' || square.type === 'utility') {
      setMessage(`${square.type === 'railroad' ? 'Metrobüs istasyonları' : 'İdareler'} yükseltilemez!`);
      return;
    }
    
    const upgradeCost = 100; // Fixed upgrade cost for simplicity

    if (currentPlayer.money < upgradeCost) {
      setMessage('Yetersiz bakiye!');
      return;
    }

    setPlayers(prev => prev.map((p, i) => 
      i === currentPlayerIndex ? {
        ...p,
        money: p.money - upgradeCost,
        properties: p.properties.map(prop => 
          prop.id === squareId ? { ...prop, level: prop.level + 1 } : prop
        )
      } : p
    ));
    setMessage(`${square.name} seviyesi yükseltildi!`);
  };

  const sellProperty = (squareId: number) => {
    const currentPlayer = players[currentPlayerIndex];
    const property = currentPlayer.properties.find(p => p.id === squareId);
    if (!property) return;

    const square = BOARD_SQUARES.find(s => s.id === squareId)!;
    const sellPrice = Math.floor((square.price || 100) * 0.5);

    setPlayers(prev => prev.map((p, i) => 
      i === currentPlayerIndex ? {
        ...p,
        money: p.money + sellPrice,
        properties: p.properties.filter(prop => prop.id !== squareId)
      } : p
    ));
    setMessage(`${square.name} satıldı. ${sellPrice} TL iade alındı.`);
  };

  const payDebt = () => {
    if (!debt) return;
    const currentPlayer = players[currentPlayerIndex];
    
    if (currentPlayer.money < debt.amount) {
      setMessage('Borcu ödemek için hala yeterli paranız yok!');
      return;
    }

    setPlayers(prev => prev.map((p, i) => {
      if (i === currentPlayerIndex) return { ...p, money: p.money - debt.amount };
      if (debt.to !== 'bank' && i === debt.to) return { ...p, money: p.money + debt.amount };
      return p;
    }));

    setDebt(null);
    setMessage('Borç ödendi.');
    setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
  };

  const declareBankruptcy = () => {
    const currentPlayer = players[currentPlayerIndex];
    const creditorId = debt?.to;
    
    // Transfer jail cards to creditor if player, else return to pool
    if (creditorId === 'bank') {
      const jailCardIds = [5, 55, 33];
      setAvailableJailCardIds(prev => {
        let newPool = [...prev];
        for (let i = 0; i < currentPlayer.getOutOfJailCards; i++) {
          const missingId = jailCardIds.find(id => !newPool.includes(id));
          if (missingId) newPool.push(missingId);
        }
        return newPool;
      });
    }

    setPlayers(prev => {
      const newPlayers = prev.filter((_, i) => i !== currentPlayerIndex);
      
      // Transfer properties and jail cards to creditor if not bank
      if (creditorId !== undefined && creditorId !== 'bank') {
        return newPlayers.map(p => {
          if (p.id === creditorId) {
            return { 
              ...p, 
              properties: [...p.properties, ...currentPlayer.properties],
              getOutOfJailCards: p.getOutOfJailCards + currentPlayer.getOutOfJailCards
            };
          }
          return p;
        });
      }
      return newPlayers;
    });

    setDebt(null);
    setMessage(`${currentPlayer.name} iflas etti!`);

    if (players.length <= 2) {
      const winner = players.find((_, i) => i !== currentPlayerIndex)!;
      setMessage(`OYUN BİTTİ! KAZANAN: ${winner.name}`);
    } else {
      setCurrentPlayerIndex((prev) => prev % (players.length - 1));
    }
  };

  const executeTrade = () => {
    if (!activeTrade) return;
    const fromPlayer = players.find(p => p.id === activeTrade.fromPlayerId)!;
    const toPlayer = players.find(p => p.id === activeTrade.toPlayerId)!;

    // Validation
    if (fromPlayer.money < activeTrade.offer.money || toPlayer.money < activeTrade.request.money) {
      setMessage('Yetersiz bakiye!');
      return;
    }
    if (fromPlayer.getOutOfJailCards < activeTrade.offer.getOutOfJailCards || toPlayer.getOutOfJailCards < activeTrade.request.getOutOfJailCards) {
      setMessage('Yetersiz hapis kartı!');
      return;
    }

    setPlayers(prev => prev.map(p => {
      if (p.id === activeTrade.fromPlayerId) {
        return {
          ...p,
          money: p.money - activeTrade.offer.money + activeTrade.request.money,
          getOutOfJailCards: p.getOutOfJailCards - activeTrade.offer.getOutOfJailCards + activeTrade.request.getOutOfJailCards,
          properties: [
            ...p.properties.filter(prop => !activeTrade.offer.properties.includes(prop.id)),
            ...toPlayer.properties.filter(prop => activeTrade.request.properties.includes(prop.id))
          ]
        };
      }
      if (p.id === activeTrade.toPlayerId) {
        return {
          ...p,
          money: p.money - activeTrade.request.money + activeTrade.offer.money,
          getOutOfJailCards: p.getOutOfJailCards - activeTrade.request.getOutOfJailCards + activeTrade.offer.getOutOfJailCards,
          properties: [
            ...p.properties.filter(prop => !activeTrade.request.properties.includes(prop.id)),
            ...fromPlayer.properties.filter(prop => activeTrade.offer.properties.includes(prop.id))
          ]
        };
      }
      return p;
    }));

    setIsTradeModalOpen(false);
    setActiveTrade(null);
    setMessage(`${fromPlayer.name} ve ${toPlayer.name} arasında takas gerçekleşti!`);
  };

  const generateBoardAsset = async () => {
    setIsGenerating(true);
    try {
      const prompt = `A high-definition, top-down digital illustration of a customized 'ESENPOLY' digital game board map, presented as a full-screen application asset. The main game environment fills the entire display area, with no other interface elements, menus, or borders visible. Board Title: A thick black rectangular frame in the central area with a clear, stylized title reads "ESENPOLY". The letters of "ESENPOLY" are rendered with strictly alternating red and white fill colors (E - red, S - white, E - red, N - white, P - red, O - white, L - red, Y - white). Corner Squares: Top-Left Corner (Evin): Visualized as a cozy traditional Turkish house with a small garden. The text clearly reads "EVİN". Top-Right Corner (Go to Jail): Features an illustration of the character Rıza Baba from 'Arka Sokaklar', wearing his police jacket and pointing sternly. The text inside the square clearly reads "KIRAC POLİS MERKEZİ'NE GİT". Bottom-Left Corner (Jail): Visualized as a standard prison cell with iron bars, containing a generic inmate figure. The main title of this square is "KODES" or "HAPİSHANE". Active Game State: Several custom game tokens placed on different mülks. A few green 'Daire' and red 'Rezidans' slots filled on various mülks. Two dice rest in the central area. The central Chance and Community Chest decks are present, with one Chance and one Community Chest card drawn and face-up. All text is in Turkish. The background hints at the Esenyurt and Istanbul urban landscapes. Art style: Modern, vectorized 3D illustration with a rich, detailed feel.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: prompt }] },
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setBoardImage(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }
    } catch (error) {
      console.error('Generation failed:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const topRow = BOARD_SQUARES.filter(s => s.position >= 20 && s.position <= 30).sort((a, b) => a.position - b.position);
  const bottomRow = BOARD_SQUARES.filter(s => s.position >= 0 && s.position <= 10).sort((a, b) => b.position - a.position);
  const leftCol = BOARD_SQUARES.filter(s => s.position >= 11 && s.position <= 19).sort((a, b) => b.position - a.position);
  const rightCol = BOARD_SQUARES.filter(s => s.position >= 31 && s.position <= 39).sort((a, b) => a.position - b.position);

  return (
    <div className="fixed inset-0 bg-stone-900 overflow-hidden font-sans text-stone-900 select-none">
      <AnimatePresence mode="wait">
        {!gameStarted ? (
          <motion.div
            key="start-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-stone-900 text-white p-8"
          >
            <div className="absolute inset-0 opacity-20 pointer-events-none">
              <img 
                src="https://picsum.photos/seed/esenyurt/1920/1080?blur=10" 
                alt="Background" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* Name Customization Modal */}
            <AnimatePresence>
              {isNamingModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-8"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    className="bg-stone-100 w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border-4 border-black"
                  >
                    <div className="p-6 bg-black text-white flex items-center justify-between">
                      <h2 className="text-xl font-black uppercase tracking-tighter">İsimleri Özelleştir</h2>
                      <button 
                        onClick={() => setIsNamingModalOpen(false)}
                        className="p-1 hover:bg-white/10 rounded-full transition-colors"
                      >
                        <RefreshCw className="w-6 h-6 rotate-45" />
                      </button>
                    </div>
                    <div className="p-8 space-y-4">
                      {Array.from({ length: playerCount }).map((_, i) => (
                        <div key={i} className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-stone-400">Oyuncu {i + 1}</label>
                          <div className="flex items-center gap-3">
                            <div className={`w-4 h-4 rounded-full ${playerColors[i]}`} />
                            <input
                              type="text"
                              value={customNames[i]}
                              onChange={(e) => {
                                const newNames = [...customNames];
                                newNames[i] = e.target.value;
                                setCustomNames(newNames);
                              }}
                              className="flex-1 bg-white border-2 border-black/10 rounded-xl px-4 py-2 font-bold focus:border-red-500 outline-none transition-all text-black"
                              placeholder={`Oyuncu ${i + 1} İsmi`}
                            />
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() => setIsNamingModalOpen(false)}
                        className="w-full py-4 bg-red-600 text-white font-black uppercase tracking-widest rounded-xl hover:bg-red-700 transition-all mt-4"
                      >
                        Kaydet
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Turn Order Determination Modal */}
            <AnimatePresence>
              {isDeterminingOrder && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[110] bg-black/95 backdrop-blur-xl flex items-center justify-center p-8"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 50 }}
                    animate={{ scale: 1, y: 0 }}
                    className="bg-stone-100 w-full max-w-4xl rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-black flex flex-col"
                  >
                    <div className="p-10 bg-black text-white text-center relative">
                      <h2 className="text-5xl font-black uppercase tracking-tighter mb-2">SIRA BELİRLEME</h2>
                      <p className="text-stone-400 font-bold uppercase tracking-widest">En yüksek zarı atan oyuna başlar!</p>
                      
                      {orderRolls.length < playerCount && (
                        <button
                          onClick={() => {
                            const newRolls = [...orderRolls];
                            players.forEach(p => {
                              if (!newRolls.find(r => r.playerId === p.id)) {
                                newRolls.push({
                                  playerId: p.id,
                                  roll: Math.floor(Math.random() * 12) + 1,
                                  name: p.name,
                                  color: p.color
                                });
                              }
                            });
                            setOrderRolls(newRolls);
                          }}
                          className="absolute right-10 top-1/2 -translate-y-1/2 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-black uppercase text-xs tracking-widest transition-all"
                        >
                          HEPSİNİ AT
                        </button>
                      )}
                    </div>
                    
                    <div className="p-12 flex-1 overflow-y-auto">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {players.map((player) => {
                          const rollData = orderRolls.find(r => r.playerId === player.id);
                          return (
                            <div 
                              key={player.id} 
                              className={`p-6 rounded-3xl border-4 transition-all ${
                                rollData ? 'bg-white border-black shadow-lg' : 'bg-stone-200 border-dashed border-stone-400 opacity-60'
                              }`}
                            >
                              <div className="flex items-center gap-4 mb-4">
                                <div className={`w-10 h-10 rounded-full ${player.color} border-4 border-black shadow-inner`} />
                                <div className="text-xl font-black uppercase tracking-tighter">{player.name}</div>
                              </div>
                              
                              <div className="flex flex-col items-center justify-center py-4">
                                {rollData ? (
                                  <motion.div 
                                    initial={{ scale: 0, rotate: -180 }}
                                    animate={{ scale: 1, rotate: 0 }}
                                    className="text-7xl font-black text-red-600 font-mono"
                                  >
                                    {rollData.roll}
                                  </motion.div>
                                ) : (
                                  <button
                                    onClick={() => {
                                      const roll = Math.floor(Math.random() * 12) + 1; // Double dice roll equivalent
                                      setOrderRolls(prev => [...prev, { 
                                        playerId: player.id, 
                                        roll, 
                                        name: player.name, 
                                        color: player.color 
                                      }]);
                                    }}
                                    className="w-full py-4 bg-black text-white rounded-2xl font-black uppercase tracking-widest hover:bg-red-600 transition-colors flex items-center justify-center gap-2"
                                  >
                                    <RefreshCw className="w-5 h-5" />
                                    ZAR AT
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-10 bg-stone-200 border-t-4 border-black flex justify-center">
                      <button
                        disabled={orderRolls.length < players.length}
                        onClick={() => finalizeOrder(orderRolls)}
                        className={`px-20 py-6 rounded-2xl font-black uppercase tracking-[0.2em] text-xl transition-all shadow-xl ${
                          orderRolls.length === players.length
                            ? 'bg-red-600 text-white hover:bg-red-700 hover:scale-105 active:scale-95'
                            : 'bg-stone-400 text-stone-600 cursor-not-allowed grayscale'
                        }`}
                      >
                        OYUNU BAŞLAT
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Jail Action Modal */}
            <AnimatePresence>
              {isJailModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[120] bg-black/95 backdrop-blur-xl flex items-center justify-center p-8"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 50 }}
                    animate={{ scale: 1, y: 0 }}
                    className="bg-stone-100 w-full max-w-2xl rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-black flex flex-col"
                  >
                    <div className="p-10 bg-red-900 text-white text-center border-b-8 border-black">
                      <div className="flex justify-center mb-4">
                        <div className="p-4 bg-black rounded-full">
                          <Train className="w-12 h-12 text-white" />
                        </div>
                      </div>
                      <h2 className="text-5xl font-black uppercase tracking-tighter mb-2">HAPİSHANE</h2>
                      <p className="text-red-200 font-bold uppercase tracking-widest">
                        {players[currentPlayerIndex]?.name} için karar vakti!
                      </p>
                    </div>
                    
                    <div className="p-10 space-y-8">
                      {/* Status Section */}
                      <div className="bg-white p-6 rounded-3xl border-4 border-black shadow-lg">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-sm font-black uppercase tracking-widest text-stone-400">Kalan Hak</span>
                          <div className="flex gap-2">
                            {[1, 2, 3].map(i => (
                              <div 
                                key={i} 
                                className={`w-4 h-4 rounded-full border-2 border-black ${
                                  i <= (3 - jailRolls.length) ? 'bg-green-500' : 'bg-stone-300'
                                }`} 
                              />
                            ))}
                          </div>
                        </div>
                        
                        <div className="flex justify-center gap-4">
                          {jailRolls.map((roll, idx) => (
                            <div key={idx} className="flex gap-1 bg-stone-100 p-3 rounded-xl border-2 border-black">
                              <span className="font-black text-xl">{roll[0]}</span>
                              <span className="font-black text-xl">-</span>
                              <span className="font-black text-xl">{roll[1]}</span>
                            </div>
                          ))}
                          {jailRolls.length === 0 && (
                            <div className="text-stone-400 font-bold uppercase italic py-2">Henüz zar atılmadı</div>
                          )}
                        </div>
                      </div>

                      {/* Actions Section */}
                      <div className="grid grid-cols-1 gap-4">
                        <button
                          disabled={jailRolls.length >= 3 || isRolling}
                          onClick={rollJailDice}
                          className={`group relative py-6 rounded-2xl font-black uppercase tracking-[0.2em] text-xl transition-all shadow-xl overflow-hidden ${
                            jailRolls.length < 3 && !isRolling
                              ? 'bg-black text-white hover:bg-red-600'
                              : 'bg-stone-300 text-stone-500 cursor-not-allowed'
                          }`}
                        >
                          <span className="relative z-10 flex items-center justify-center gap-3">
                            <RefreshCw className={`w-6 h-6 ${isRolling ? 'animate-spin' : ''}`} />
                            {isRolling ? 'ZARLAR DÖNÜYOR...' : `ŞANSINI DENE (${3 - jailRolls.length} HAK)`}
                          </span>
                        </button>

                        <div className="grid grid-cols-2 gap-4">
                          <button
                            disabled={players[currentPlayerIndex]?.getOutOfJailCards === 0}
                            onClick={useJailCard}
                            className={`py-4 rounded-2xl font-black uppercase tracking-widest text-sm transition-all border-4 ${
                              players[currentPlayerIndex]?.getOutOfJailCards > 0
                                ? 'bg-blue-600 text-white border-black hover:bg-blue-700'
                                : 'bg-stone-200 text-stone-400 border-stone-300 cursor-not-allowed'
                            }`}
                          >
                            KART KULLAN ({players[currentPlayerIndex]?.getOutOfJailCards})
                          </button>
                          
                          <button
                            onClick={payJailFine}
                            className="py-4 bg-amber-500 text-black border-4 border-black rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-amber-600 transition-all"
                          >
                            50 TL ÖDE VE ÇIK
                          </button>
                        </div>
                      </div>

                      {/* Info Section */}
                      <div className="bg-stone-200 p-6 rounded-3xl border-4 border-black border-dashed">
                        <h3 className="text-xs font-black uppercase tracking-widest text-stone-500 mb-3">Kart Sahipleri</h3>
                        <div className="flex flex-wrap gap-3">
                          {players.map(p => (
                            <div key={p.id} className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border-2 border-black text-[10px] font-bold">
                              <div className={`w-2 h-2 rounded-full ${p.color}`} />
                              <span>{p.name}: {p.getOutOfJailCards} Kart</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="relative z-10 text-center max-w-2xl w-full">
              <motion.div
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mb-12"
              >
                <div className="inline-block p-4 bg-black border-4 border-white rounded-sm shadow-2xl mb-6">
                  <h1 className="text-8xl font-black tracking-tighter uppercase">
                    <span className="text-red-600">E</span>
                    <span className="text-white">S</span>
                    <span className="text-red-600">E</span>
                    <span className="text-white">N</span>
                    <span className="text-red-600">P</span>
                    <span className="text-white">O</span>
                    <span className="text-red-600">L</span>
                    <span className="text-white">Y</span>
                  </h1>
                </div>
                <p className="text-xl font-mono text-stone-400 uppercase tracking-[0.3em]">Esenyurt Emlak Krallığı</p>
              </motion.div>

              <motion.div
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="space-y-8"
              >
                <div className="flex flex-col items-center gap-8">
                  <div className="flex flex-col items-center gap-4">
                    <span className="text-sm font-bold uppercase tracking-widest text-stone-500">Oyuncu Sayısı Seçin</span>
                    <div className="flex gap-4">
                      {[2, 3, 4, 5, 6].map((num) => (
                        <button
                          key={num}
                          onClick={() => setPlayerCount(num)}
                          className={`w-12 h-12 rounded-full border-2 font-bold transition-all ${
                            playerCount === num 
                              ? 'bg-red-600 border-red-600 text-white scale-110 shadow-[0_0_20px_rgba(220,38,38,0.5)]' 
                              : 'border-stone-700 text-stone-500 hover:border-white hover:text-white'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => setIsNamingModalOpen(true)}
                    className="px-10 py-4 bg-stone-800 hover:bg-stone-700 text-white rounded-xl border-2 border-stone-700 hover:border-red-500 transition-all font-black uppercase text-xs tracking-[0.2em] flex items-center gap-3 shadow-2xl group"
                  >
                    <User className="w-5 h-5 text-red-500 group-hover:scale-110 transition-transform" />
                    İsimleri Özelleştir
                  </button>
                </div>

                <button
                  onClick={startGame}
                  className="group relative px-16 py-6 bg-white text-black font-black text-2xl uppercase tracking-[0.2em] rounded-sm overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-2xl"
                >
                  <span className="relative z-10">OYNA</span>
                  <motion.div 
                    className="absolute inset-0 bg-red-600"
                    initial={{ x: '-100%' }}
                    whileHover={{ x: 0 }}
                    transition={{ type: 'tween' }}
                  />
                </button>
              </motion.div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="game-board"
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-stone-300"
          >
            {/* Immersive Background */}
            <div className="absolute inset-0 pointer-events-none">
              {boardImage ? (
                <img src={boardImage} alt="Board Asset" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full bg-stone-400 flex items-center justify-center">
                  <Loader2 className="w-12 h-12 animate-spin text-stone-500" />
                </div>
              )}
            </div>

            {/* The Grid Board (Overlay on top of AI image) */}
            <div className="relative z-10 p-0 transform scale-[0.85] 2xl:scale-100 w-full max-w-[900px] aspect-square">
              <div className="grid grid-cols-[1.5fr_repeat(9,1fr)_1.5fr] grid-rows-[1.5fr_repeat(9,1fr)_1.5fr] gap-0 bg-black/20 backdrop-blur-[2px] w-full h-full border-4 border-black shadow-2xl">
                {/* Top Row */}
                {topRow.map((s, i) => (
                  <div key={s.id} style={{ gridColumn: i + 1, gridRow: 1 }}>
                    <SquareComponent 
                      square={s} 
                      playersOnSquare={players.filter(p => p.position === s.position)} 
                      side="top" 
                      owner={players.find(p => p.properties.some(prop => prop.id === s.id))}
                    />
                  </div>
                ))}

                {/* Left Column */}
                {leftCol.map((s, i) => (
                  <div key={s.id} style={{ gridColumn: 1, gridRow: i + 2 }}>
                    <SquareComponent 
                      square={s} 
                      playersOnSquare={players.filter(p => p.position === s.position)} 
                      side="left" 
                      owner={players.find(p => p.properties.some(prop => prop.id === s.id))}
                    />
                  </div>
                ))}

                {/* Right Column */}
                {rightCol.map((s, i) => (
                  <div key={s.id} style={{ gridColumn: 11, gridRow: i + 2 }}>
                    <SquareComponent 
                      square={s} 
                      playersOnSquare={players.filter(p => p.position === s.position)} 
                      side="right" 
                      owner={players.find(p => p.properties.some(prop => prop.id === s.id))}
                    />
                  </div>
                ))}

                {/* Bottom Row */}
                {bottomRow.map((s, i) => (
                  <div key={s.id} style={{ gridColumn: i + 1, gridRow: 11 }}>
                    <SquareComponent 
                      square={s} 
                      playersOnSquare={players.filter(p => p.position === s.position)} 
                      side="bottom" 
                      owner={players.find(p => p.properties.some(prop => prop.id === s.id))}
                    />
                  </div>
                ))}

            {/* Center Area */}
            <div className="col-start-2 col-end-11 row-start-2 row-end-11 relative flex items-center justify-center bg-white/90 shadow-inner">
              {/* Chance Deck (Top Right) */}
              <div className="absolute top-12 right-12 w-32 h-44 bg-yellow-100 border-2 border-black/20 rounded-xl shadow-lg rotate-[30deg] flex flex-col items-center justify-center p-4">
                <div className="w-full h-full border-2 border-dashed border-yellow-300 rounded-lg flex flex-col items-center justify-center">
                  <span className="text-yellow-600 font-black text-2xl mb-2">?</span>
                  <span className="text-yellow-700 font-black text-xs uppercase tracking-widest">KADER</span>
                </div>
              </div>

              {/* Community Chest Deck (Bottom Left) */}
              <div className="absolute bottom-12 left-12 w-32 h-44 bg-sky-100 border-2 border-black/20 rounded-xl shadow-lg rotate-[30deg] flex flex-col items-center justify-center p-4">
                <div className="w-full h-full border-2 border-dashed border-sky-300 rounded-lg flex flex-col items-center justify-center">
                  <Coins className="w-8 h-8 text-sky-600 mb-2" />
                  <span className="text-sky-700 font-black text-[10px] uppercase tracking-tighter text-center leading-none">HAZİNE</span>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center space-y-8 z-10">
                <div className="flex gap-6 justify-center">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${dice[0]}-${dice[1]}`}
                      initial={{ rotate: -20, scale: 0.8, opacity: 0 }}
                      animate={{ rotate: 0, scale: 1, opacity: 1 }}
                      className="flex gap-6"
                    >
                      <div className="w-20 h-20 bg-white border-[6px] border-black rounded-2xl flex items-center justify-center text-4xl font-black shadow-[0_10px_30px_-5px_rgba(0,0,0,0.3)]">
                        {dice[0]}
                      </div>
                      <div className="w-20 h-20 bg-white border-[6px] border-black rounded-2xl flex items-center justify-center text-4xl font-black shadow-[0_10px_30px_-5px_rgba(0,0,0,0.3)]">
                        {dice[1]}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                <button
                  onClick={rollDice}
                  disabled={isRolling || !!selectedSquare || !!debt}
                  className="px-16 py-5 bg-red-600 text-white font-black text-xl uppercase tracking-[0.2em] rounded-full hover:bg-red-700 active:scale-95 transition-all shadow-[0_20px_40px_-10px_rgba(220,38,38,0.5)] disabled:opacity-50 flex items-center gap-4 mx-auto"
                >
                  {isRolling ? <Loader2 className="w-8 h-8 animate-spin" /> : <Dice5 className="w-8 h-8" />}
                  {players[currentPlayerIndex].isInJail ? 'Hapisten Çıkmak İçin Zar At' : 'Zar At'}
                </button>

                {players[currentPlayerIndex].isInJail && players[currentPlayerIndex].getOutOfJailCards > 0 && (
                  <button
                    onClick={() => {
                      setPlayers(prev => prev.map((p, i) => 
                        i === currentPlayerIndex ? { ...p, isInJail: false, jailTurns: 0, getOutOfJailCards: p.getOutOfJailCards - 1 } : p
                      ));
                      // Add one jail card back to pool (arbitrarily pick one that is NOT in the pool)
                      const jailCardIds = [5, 55, 33];
                      setAvailableJailCardIds(prev => {
                        const missingId = jailCardIds.find(id => !prev.includes(id));
                        return missingId ? [...prev, missingId] : prev;
                      });
                      setMessage("Hapisten çıkış kartını kullandın ve özgürsün!");
                    }}
                    className="px-8 py-3 bg-blue-600 text-white font-black text-sm uppercase tracking-widest rounded-full hover:bg-blue-700 transition-all shadow-lg flex items-center gap-2 mx-auto"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Hapisten Çıkış Kartı Kullan
                  </button>
                )}
              </div>
            </div>
              </div>
            </div>

            {/* HUD Elements (Minimal) */}
            <div className="absolute top-8 left-8 z-20 space-y-4">
              {players.map((p, i) => (
                <motion.div 
                  key={p.id} 
                  initial={{ x: -100, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  className={`p-4 rounded-xl bg-white/90 backdrop-blur-sm shadow-xl border-l-8 ${p.color.replace('bg-', 'border-')} ${currentPlayerIndex === i ? 'scale-110 ring-4 ring-red-500/20' : 'opacity-80'} transition-all w-56`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-black text-xs uppercase">{p.name}</span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => {
                          const newName = prompt(`${p.name} için yeni isim:`, p.name);
                          if (newName && newName.trim()) {
                            setPlayers(prev => prev.map(player => 
                              player.id === p.id ? { ...player, name: newName.trim() } : player
                            ));
                            setCustomNames(prev => {
                              const next = [...prev];
                              next[p.id] = newName.trim();
                              return next;
                            });
                          }
                        }}
                        className="p-1 hover:bg-black/10 rounded transition-colors"
                        title="İsim Değiştir"
                      >
                        <User className="w-3 h-3 text-stone-400" />
                      </button>
                      <div className={`w-3 h-3 rounded-full ${p.color}`} />
                    </div>
                  </div>
                  <div className="text-xl font-mono font-bold tracking-tighter">{p.money} TL</div>
                </motion.div>
              ))}
            </div>

            <div className="absolute bottom-8 left-8 z-20 max-w-sm">
              <motion.div 
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="p-6 rounded-2xl bg-black/90 text-white shadow-2xl border border-white/10 backdrop-blur-md"
              >
                <div className="text-[10px] uppercase font-black tracking-widest opacity-40 mb-2">Sıradaki Hamle</div>
                <p className="text-lg font-bold leading-tight">{message}</p>
              </motion.div>
            </div>

            <div className="absolute top-8 right-8 z-20 flex items-center gap-4">
              <button
                onClick={() => {
                  const firstOtherPlayer = players.find(p => p.id !== currentPlayerIndex);
                  setTradeTargetId(firstOtherPlayer?.id ?? null);
                  setActiveTrade({
                    fromPlayerId: currentPlayerIndex,
                    toPlayerId: firstOtherPlayer?.id ?? 0,
                    offer: { money: 0, properties: [], getOutOfJailCards: 0 },
                    request: { money: 0, properties: [], getOutOfJailCards: 0 }
                  });
                  setIsTradeModalOpen(true);
                }}
                className="px-6 py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl backdrop-blur-md transition-all border border-white/10 font-black uppercase text-xs tracking-widest flex items-center gap-3 shadow-2xl"
              >
                <RefreshCw className="w-5 h-5" />
                Takas Yap
              </button>

              <button
                onClick={() => setIsManagementOpen(true)}
                className="px-6 py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl backdrop-blur-md transition-all border border-white/10 font-black uppercase text-xs tracking-widest flex items-center gap-3 shadow-2xl"
              >
                <Building2 className="w-5 h-5" />
                Mülk Yönetimi
              </button>
              
              <button
                onClick={() => setGameStarted(false)}
                className="p-4 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-all border border-white/10 shadow-2xl"
              >
                <RefreshCw className="w-6 h-6" />
              </button>
            </div>

            {/* Property Management Panel (Overlay) */}
            <AnimatePresence>
              {isManagementOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-8"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 20 }}
                    animate={{ scale: 1, y: 0 }}
                    className="bg-stone-100 w-full max-w-4xl max-h-[80vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl border-4 border-black"
                  >
                    <div className="p-8 bg-black text-white flex items-center justify-between">
                      <div>
                        <h2 className="text-3xl font-black uppercase tracking-tighter">Mülk Yönetimi</h2>
                        <p className="text-white/50 text-xs font-bold uppercase tracking-widest mt-1">Tüm oyuncuların varlıklarını yönetin</p>
                      </div>
                      <button 
                        onClick={() => setIsManagementOpen(false)}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors"
                      >
                        <RefreshCw className="w-8 h-8 rotate-45" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 space-y-12">
                      {players.map((player) => (
                        <div key={player.id} className="space-y-4">
                          <div className="flex items-center justify-between border-b-2 border-black/10 pb-2">
                            <div className="flex items-center gap-3">
                              <div className={`w-6 h-6 rounded-full ${player.color}`} />
                              <h3 className="text-xl font-black uppercase">{player.name}</h3>
                            </div>
                            <div className="text-xl font-mono font-bold text-red-600">{player.money} TL</div>
                          </div>

                          {player.properties.length === 0 ? (
                            <p className="text-stone-400 italic text-sm">Henüz mülk sahibi değil.</p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {player.properties.map((prop) => {
                                const square = BOARD_SQUARES.find(s => s.id === prop.id)!;
                                const levelNames = ['Arsa', '1 Ev', '2 Ev', '3 Ev', '4 Ev', 'Gökdelen'];
                                
                                let currentRent = 0;
                                if (square.type === 'railroad') {
                                  const ownedRailroads = player.properties.filter(p => {
                                    const s = BOARD_SQUARES.find(sq => sq.id === p.id);
                                    return s?.type === 'railroad';
                                  }).length;
                                  currentRent = ownedRailroads * 50;
                                } else {
                                  const baseRent = square.rent || (square.price ? Math.floor(square.price * 0.1) : 10);
                                  let increment = 0;
                                  const color = square.color || '';
                                  if (color === 'bg-amber-900' || color === 'bg-sky-400') increment = 50;
                                  else if (color === 'bg-pink-500' || color === 'bg-orange-500') increment = 100;
                                  else if (color === 'bg-red-600' || color === 'bg-yellow-400') increment = 150;
                                  else if (color === 'bg-green-600' || color === 'bg-blue-700') increment = 200;
                                  currentRent = prop.level === 0 ? baseRent : prop.level * increment;
                                }

                                return (
                                  <div key={prop.id} className="bg-white border-2 border-black/10 rounded-2xl p-4 flex items-center justify-between group hover:border-black transition-all">
                                    <div className="flex items-center gap-4">
                                      <div className={`w-3 h-12 rounded-full ${square.color || 'bg-stone-800'}`} />
                                      <div>
                                        <h4 className="font-black uppercase text-sm">{square.name}</h4>
                                        <div className="flex items-center gap-2 mt-1">
                                          <span className="text-[10px] font-bold bg-stone-100 px-2 py-0.5 rounded uppercase">{levelNames[prop.level]}</span>
                                          <span className="text-[10px] font-mono text-red-600 font-bold">Kira: {currentRent} TL</span>
                                        </div>
                                      </div>
                                    </div>

                                    {currentPlayerIndex === player.id && (
                                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {prop.level < 5 && (
                                          <button
                                            onClick={() => upgradeProperty(prop.id)}
                                            className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                                            title="Yükselt (100 TL)"
                                          >
                                            <Home className="w-4 h-4" />
                                          </button>
                                        )}
                                        <button
                                          onClick={() => sellProperty(prop.id)}
                                          className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                                          title="Sat"
                                        >
                                          <Coins className="w-4 h-4" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Card Selection Modal */}
            <AnimatePresence>
              {isCardModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-md flex items-center justify-center p-8"
                >
                  <div className="max-w-5xl w-full">
                    <div className="text-center mb-12">
                      <h2 className="text-5xl font-black text-white uppercase tracking-tighter mb-4">
                        {revealedCard ? 'KADERİN BELLİ OLDU' : 'KARTINI SEÇ'}
                      </h2>
                      <p className="text-stone-400 font-bold uppercase tracking-widest">
                        {revealedCard ? 'Kartın etkisini aşağıda görebilirsin.' : 'Geleceğin bu 3 karttan birinde gizli...'}
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      {activeCards.map((card, idx) => {
                        const isSelected = revealedCard?.id === card.id;
                        const isAnySelected = !!revealedCard;
                        
                        return (
                          <motion.div
                            key={idx}
                            initial={{ y: 100, opacity: 0 }}
                            animate={{ 
                              y: isSelected ? -20 : 0, 
                              opacity: isAnySelected && !isSelected ? 0.3 : 1,
                              scale: isSelected ? 1.1 : 1
                            }}
                            transition={{ delay: idx * 0.1 }}
                            whileHover={!isAnySelected ? { y: -20, scale: 1.05 } : {}}
                            onClick={() => !isAnySelected && handleCardSelect(card)}
                            className={`relative aspect-[2/3] bg-white rounded-[2rem] shadow-2xl overflow-hidden group border-8 transition-all ${isSelected ? 'border-red-600' : 'border-black'} ${!isAnySelected ? 'cursor-pointer' : 'cursor-default'}`}
                          >
                            <div className={`absolute inset-0 ${card.type === 'chance' ? 'bg-orange-500' : 'bg-blue-600'} opacity-10 group-hover:opacity-20 transition-opacity`} />
                            
                            <div className="absolute top-0 left-0 right-0 p-8 flex justify-between items-start">
                              <div className={`p-3 rounded-2xl ${card.type === 'chance' ? 'bg-orange-500' : 'bg-blue-600'} text-white shadow-lg`}>
                                {card.type === 'chance' ? <Zap className="w-8 h-8" /> : <ImageIcon className="w-8 h-8" />}
                              </div>
                              <div className="text-4xl font-black opacity-10">?</div>
                            </div>
                            
                            <div className="absolute inset-0 flex items-center justify-center p-10 text-center">
                              {isSelected ? (
                                <motion.p 
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  className="text-xl font-black uppercase leading-tight tracking-tight text-black"
                                >
                                  {card.text}
                                </motion.p>
                              ) : (
                                <div className="text-6xl font-black text-stone-200">?</div>
                              )}
                            </div>
                            
                            {isSelected && (
                              <div className="absolute bottom-0 left-0 right-0 p-8">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    applyCardAction();
                                  }}
                                  className="w-full py-4 bg-red-600 text-white font-black uppercase tracking-widest rounded-xl hover:bg-red-700 transition-all shadow-xl"
                                >
                                  TAMAM
                                </button>
                              </div>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Trade Modal */}
            <AnimatePresence>
              {isTradeModalOpen && activeTrade && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[150] bg-black/95 backdrop-blur-xl flex items-center justify-center p-8"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 50 }}
                    animate={{ scale: 1, y: 0 }}
                    className="bg-stone-100 w-full max-w-6xl rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-black flex flex-col max-h-[90vh]"
                  >
                    <div className="p-8 bg-black text-white flex items-center justify-between">
                      <div>
                        <h2 className="text-4xl font-black uppercase tracking-tighter">Takas Masası</h2>
                        <p className="text-white/50 text-xs font-bold uppercase tracking-widest mt-1">Anlaşma zemini arayın</p>
                      </div>
                      <button 
                        onClick={() => setIsTradeModalOpen(false)}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors"
                      >
                        <RefreshCw className="w-8 h-8 rotate-45" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
                      {/* Left Side: Offer */}
                      <div className="space-y-8">
                        <div className="flex items-center gap-4 border-b-4 border-black pb-4">
                          <div className={`w-10 h-10 rounded-full ${players[activeTrade.fromPlayerId].color}`} />
                          <div>
                            <h3 className="text-2xl font-black uppercase">Senin Teklifin</h3>
                            <p className="text-stone-400 text-xs font-bold uppercase tracking-widest">{players[activeTrade.fromPlayerId].name}</p>
                          </div>
                        </div>

                        <div className="space-y-6">
                          <div className="bg-white p-6 rounded-3xl border-4 border-black/5 shadow-inner">
                            <label className="text-[10px] font-black uppercase tracking-widest text-stone-400 mb-2 block">Para Teklifi</label>
                            <div className="flex items-center gap-4">
                              <input 
                                type="number" 
                                value={activeTrade.offer.money}
                                onChange={(e) => setActiveTrade({
                                  ...activeTrade,
                                  offer: { ...activeTrade.offer, money: Math.min(players[activeTrade.fromPlayerId].money, Math.max(0, parseInt(e.target.value) || 0)) }
                                })}
                                className="flex-1 bg-stone-50 border-2 border-black/10 rounded-xl px-4 py-3 font-mono font-bold text-2xl outline-none focus:border-red-500 transition-all"
                              />
                              <span className="text-xl font-black">TL</span>
                            </div>
                            <p className="text-[10px] text-stone-400 mt-2 font-bold uppercase">Mevcut: {players[activeTrade.fromPlayerId].money} TL</p>
                          </div>

                          <div className="bg-white p-6 rounded-3xl border-4 border-black/5 shadow-inner">
                            <label className="text-[10px] font-black uppercase tracking-widest text-stone-400 mb-2 block">Hapis Kartı</label>
                            <div className="flex items-center gap-4">
                              <input 
                                type="number" 
                                value={activeTrade.offer.getOutOfJailCards}
                                onChange={(e) => setActiveTrade({
                                  ...activeTrade,
                                  offer: { ...activeTrade.offer, getOutOfJailCards: Math.min(players[activeTrade.fromPlayerId].getOutOfJailCards, Math.max(0, parseInt(e.target.value) || 0)) }
                                })}
                                className="flex-1 bg-stone-50 border-2 border-black/10 rounded-xl px-4 py-3 font-mono font-bold text-2xl outline-none focus:border-red-500 transition-all"
                              />
                              <span className="text-xl font-black">ADET</span>
                            </div>
                            <p className="text-[10px] text-stone-400 mt-2 font-bold uppercase">Mevcut: {players[activeTrade.fromPlayerId].getOutOfJailCards} ADET</p>
                          </div>

                          <div className="space-y-4">
                            <label className="text-[10px] font-black uppercase tracking-widest text-stone-400 block">Mülk Teklif Et</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                              {players[activeTrade.fromPlayerId].properties.map(prop => {
                                const square = BOARD_SQUARES.find(s => s.id === prop.id)!;
                                const isSelected = activeTrade.offer.properties.includes(prop.id);
                                return (
                                  <button
                                    key={prop.id}
                                    onClick={() => {
                                      const newProps = isSelected 
                                        ? activeTrade.offer.properties.filter(id => id !== prop.id)
                                        : [...activeTrade.offer.properties, prop.id];
                                      setActiveTrade({ ...activeTrade, offer: { ...activeTrade.offer, properties: newProps } });
                                    }}
                                    className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                                      isSelected ? 'bg-black text-white border-black' : 'bg-white border-black/5 hover:border-black/20'
                                    }`}
                                  >
                                    <div className={`w-2 h-8 rounded-full ${square.color || 'bg-stone-800'}`} />
                                    <span className="text-[10px] font-black uppercase leading-tight">{square.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Side: Request */}
                      <div className="space-y-8">
                        <div className="flex items-center justify-between border-b-4 border-black pb-4">
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-full ${players.find(p => p.id === tradeTargetId)?.color}`} />
                            <div>
                              <h3 className="text-2xl font-black uppercase">İstediğin Şey</h3>
                              <p className="text-stone-400 text-xs font-bold uppercase tracking-widest">{players.find(p => p.id === tradeTargetId)?.name}</p>
                            </div>
                          </div>
                          
                          <select 
                            value={tradeTargetId ?? ''}
                            onChange={(e) => {
                              const newId = parseInt(e.target.value);
                              setTradeTargetId(newId);
                              setActiveTrade({
                                ...activeTrade,
                                toPlayerId: newId,
                                request: { money: 0, properties: [], getOutOfJailCards: 0 }
                              });
                            }}
                            className="bg-white border-2 border-black rounded-xl px-4 py-2 font-bold uppercase text-xs outline-none"
                          >
                            {players.filter(p => p.id !== currentPlayerIndex).map(p => (
                              <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-6">
                          <div className="bg-white p-6 rounded-3xl border-4 border-black/5 shadow-inner">
                            <label className="text-[10px] font-black uppercase tracking-widest text-stone-400 mb-2 block">Para İste</label>
                            <div className="flex items-center gap-4">
                              <input 
                                type="number" 
                                value={activeTrade.request.money}
                                onChange={(e) => {
                                  const target = players.find(p => p.id === tradeTargetId);
                                  setActiveTrade({
                                    ...activeTrade,
                                    request: { ...activeTrade.request, money: Math.min(target?.money || 0, Math.max(0, parseInt(e.target.value) || 0)) }
                                  });
                                }}
                                className="flex-1 bg-stone-50 border-2 border-black/10 rounded-xl px-4 py-3 font-mono font-bold text-2xl outline-none focus:border-red-500 transition-all"
                              />
                              <span className="text-xl font-black">TL</span>
                            </div>
                            <p className="text-[10px] text-stone-400 mt-2 font-bold uppercase">Mevcut: {players.find(p => p.id === tradeTargetId)?.money} TL</p>
                          </div>

                          <div className="bg-white p-6 rounded-3xl border-4 border-black/5 shadow-inner">
                            <label className="text-[10px] font-black uppercase tracking-widest text-stone-400 mb-2 block">Hapis Kartı İste</label>
                            <div className="flex items-center gap-4">
                              <input 
                                type="number" 
                                value={activeTrade.request.getOutOfJailCards}
                                onChange={(e) => {
                                  const target = players.find(p => p.id === tradeTargetId);
                                  setActiveTrade({
                                    ...activeTrade,
                                    request: { ...activeTrade.request, getOutOfJailCards: Math.min(target?.getOutOfJailCards || 0, Math.max(0, parseInt(e.target.value) || 0)) }
                                  });
                                }}
                                className="flex-1 bg-stone-50 border-2 border-black/10 rounded-xl px-4 py-3 font-mono font-bold text-2xl outline-none focus:border-red-500 transition-all"
                              />
                              <span className="text-xl font-black">ADET</span>
                            </div>
                            <p className="text-[10px] text-stone-400 mt-2 font-bold uppercase">Mevcut: {players.find(p => p.id === tradeTargetId)?.getOutOfJailCards} ADET</p>
                          </div>

                          <div className="space-y-4">
                            <label className="text-[10px] font-black uppercase tracking-widest text-stone-400 block">Mülk İste</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
                              {players.find(p => p.id === tradeTargetId)?.properties.map(prop => {
                                const square = BOARD_SQUARES.find(s => s.id === prop.id)!;
                                const isSelected = activeTrade.request.properties.includes(prop.id);
                                return (
                                  <button
                                    key={prop.id}
                                    onClick={() => {
                                      const newProps = isSelected 
                                        ? activeTrade.request.properties.filter(id => id !== prop.id)
                                        : [...activeTrade.request.properties, prop.id];
                                      setActiveTrade({ ...activeTrade, request: { ...activeTrade.request, properties: newProps } });
                                    }}
                                    className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all text-left ${
                                      isSelected ? 'bg-black text-white border-black' : 'bg-white border-black/5 hover:border-black/20'
                                    }`}
                                  >
                                    <div className={`w-2 h-8 rounded-full ${square.color || 'bg-stone-800'}`} />
                                    <span className="text-[10px] font-black uppercase leading-tight">{square.name}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-8 bg-white border-t-4 border-black flex items-center justify-between">
                      <div className="flex items-center gap-8">
                        <div className="text-center">
                          <div className="text-[10px] font-black uppercase opacity-40">Sen Veriyorsun</div>
                          <div className="text-xl font-black">{activeTrade.offer.money} TL + {activeTrade.offer.properties.length} Mülk</div>
                        </div>
                        <RefreshCw className="w-8 h-8 text-stone-300" />
                        <div className="text-center">
                          <div className="text-[10px] font-black uppercase opacity-40">Sen Alıyorsun</div>
                          <div className="text-xl font-black">{activeTrade.request.money} TL + {activeTrade.request.properties.length} Mülk</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => setIsTradeModalOpen(false)}
                          className="px-8 py-4 bg-stone-200 text-stone-600 font-black uppercase tracking-widest rounded-2xl hover:bg-stone-300 transition-all"
                        >
                          İptal
                        </button>
                        <button
                          onClick={executeTrade}
                          className="px-12 py-4 bg-red-600 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-red-700 transition-all shadow-xl"
                        >
                          Anlaşmayı Tamamla
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {debt && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[110] bg-black/95 backdrop-blur-xl flex items-center justify-center p-8"
                >
                  <motion.div
                    initial={{ scale: 0.9, y: 50 }}
                    animate={{ scale: 1, y: 0 }}
                    className="bg-stone-100 w-full max-w-2xl rounded-[2.5rem] overflow-hidden shadow-2xl border-8 border-red-600"
                  >
                    <div className="p-8 bg-red-600 text-white text-center">
                      <ShieldAlert className="w-16 h-16 mx-auto mb-4 animate-pulse" />
                      <h2 className="text-4xl font-black uppercase tracking-tighter mb-2">BORÇ UYARISI!</h2>
                      <p className="text-red-100 font-bold">
                        {debt.to === 'bank' ? "Banka'ya" : `${players.find(p => p.id === debt.to)?.name} oyuncusuna`} 
                        <span className="text-white text-2xl mx-2">{debt.amount} TL</span> 
                        borcunuz var.
                      </p>
                    </div>
                    
                    <div className="p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div className="bg-white p-6 rounded-3xl border-4 border-black/5">
                          <div className="text-[10px] font-black uppercase tracking-widest text-stone-400 mb-1">Mevcut Bakiyeniz</div>
                          <div className="text-4xl font-mono font-black text-red-600">{players[currentPlayerIndex].money} TL</div>
                        </div>
                        
                        <div className="space-y-3">
                          <button
                            onClick={payDebt}
                            disabled={players[currentPlayerIndex].money < debt.amount}
                            className={`w-full py-6 rounded-2xl font-black uppercase tracking-widest transition-all shadow-lg ${
                              players[currentPlayerIndex].money >= debt.amount
                                ? 'bg-green-600 text-white hover:bg-green-700 hover:scale-105 active:scale-95'
                                : 'bg-stone-300 text-stone-500 cursor-not-allowed opacity-50'
                            }`}
                          >
                            Borcu Öde
                          </button>
                          
                          <button
                            onClick={declareBankruptcy}
                            className="w-full py-4 bg-stone-800 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-black transition-all"
                          >
                            İflas Et
                          </button>
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        <div className="text-sm font-black uppercase tracking-widest text-stone-500 flex items-center justify-between">
                          <span>Mülklerinizi Satın</span>
                          <span className="text-[10px] text-stone-400">(%50 Değerinde)</span>
                        </div>
                        
                        <div className="max-h-[300px] overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                          {players[currentPlayerIndex].properties.length === 0 ? (
                            <div className="text-center py-12 bg-black/5 rounded-3xl border-2 border-dashed border-black/10">
                              <p className="text-stone-400 text-sm font-bold">Satılacak mülkünüz yok.</p>
                            </div>
                          ) : (
                            players[currentPlayerIndex].properties.map(prop => {
                              const square = BOARD_SQUARES.find(s => s.id === prop.id)!;
                              const sellPrice = Math.floor((square.price || 100) * 0.5);
                              return (
                                <div key={prop.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border-2 border-black/5 hover:border-red-500/30 transition-all group">
                                  <div className="flex items-center gap-3">
                                    <div className={`w-3 h-10 rounded-full ${square.color || 'bg-stone-400'}`} />
                                    <div>
                                      <div className="text-xs font-black uppercase leading-none mb-1">{square.name}</div>
                                      <div className="text-sm font-mono font-bold text-green-600">+{sellPrice} TL</div>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => sellProperty(prop.id)}
                                    className="px-4 py-2 bg-red-50 text-red-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all"
                                  >
                                    SAT
                                  </button>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Property Purchase Card (Right Side) */}
            <AnimatePresence>
              {selectedSquare && (
                <motion.div
                  initial={{ x: 300, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: 300, opacity: 0 }}
                  className="absolute right-8 top-1/2 -translate-y-1/2 z-30 w-80 bg-white rounded-2xl shadow-2xl border-4 border-black overflow-hidden"
                >
                  <div className={`h-24 ${selectedSquare.color || 'bg-stone-800'} flex items-center justify-center p-4 text-center`}>
                    <h3 className="text-white font-black uppercase text-xl leading-tight drop-shadow-md">
                      {selectedSquare.name}
                    </h3>
                  </div>
                  
                  <div className="p-6 space-y-4">
                    <div className="text-[10px] font-black uppercase tracking-widest text-stone-400 mb-2">Yatırım Seçenekleri</div>
                    
                    {(selectedSquare.type === 'railroad' || selectedSquare.type === 'utility' ? [
                      { name: 'Arsa', price: selectedSquare.price || 0 },
                    ] : [
                      { name: 'Arsa', price: selectedSquare.price || 0 },
                      { name: '1 Ev', price: (selectedSquare.price || 0) + 50 },
                      { name: '2 Ev', price: (selectedSquare.price || 0) + 100 },
                      { name: '3 Ev', price: (selectedSquare.price || 0) + 150 },
                      { name: '4 Ev', price: (selectedSquare.price || 0) + 200 },
                      { name: 'Gökdelen', price: (selectedSquare.price || 0) + 350 },
                    ]).map((level, idx) => (
                      <button
                        key={level.name}
                        onClick={() => buyProperty(selectedSquare, level.price, level.name, idx)}
                        className="w-full flex items-center justify-between p-3 rounded-xl border-2 border-stone-100 hover:border-red-500 hover:bg-red-50 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          {level.name === 'Arsa' && <ImageIcon className="w-4 h-4 text-stone-400" />}
                          {selectedSquare.type === 'railroad' && <Train className="w-4 h-4 text-stone-800" />}
                          {selectedSquare.type === 'utility' && (selectedSquare.name.includes('SU') ? <Droplets className="w-4 h-4 text-blue-500" /> : <Zap className="w-4 h-4 text-yellow-500" />)}
                          {level.name.includes('Ev') && <Home className="w-4 h-4 text-green-600" />}
                          {level.name === 'Gökdelen' && <Building2 className="w-4 h-4 text-blue-600" />}
                          <span className="font-bold text-sm">{level.name}</span>
                        </div>
                        <span className="font-mono font-bold text-red-600 group-hover:scale-110 transition-transform">{level.price} TL</span>
                      </button>
                    ))}

                    <button
                      onClick={skipPurchase}
                      className="w-full py-3 text-stone-400 font-bold uppercase text-xs hover:text-stone-600 transition-colors"
                    >
                      Pas Geç
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
