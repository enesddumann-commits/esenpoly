export type SquareType = 'property' | 'corner' | 'tax' | 'chance' | 'chest' | 'utility' | 'railroad';

export interface Square {
  id: number;
  name: string;
  type: SquareType;
  color?: string;
  price?: number;
  rent?: number;
  position: number; // 0-39
}

export interface Player {
  id: number;
  name: string;
  color: string;
  position: number;
  money: number;
  properties: { id: number; level: number }[];
  getOutOfJailCards: number;
  nextPurchaseDiscount: number;
  nextRentSubsidy: number;
  skipNextTurn: boolean;
  isInJail: boolean;
  jailTurns: number;
}

export type CardType = 'chance' | 'chest';

export interface Card {
  id: number;
  text: string;
  type: CardType;
  action: (player: Player, players: Player[]) => { 
    updatedPlayer: Player; 
    updatedPlayers?: Player[];
    message: string;
    move?: number;
    forceDebt?: number;
  };
}

export interface TradeProposal {
  fromPlayerId: number;
  toPlayerId: number;
  offer: {
    money: number;
    properties: number[]; // square ids
    getOutOfJailCards: number;
  };
  request: {
    money: number;
    properties: number[]; // square ids
    getOutOfJailCards: number;
  };
}

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  dice: [number, number];
  isRolling: boolean;
  message: string;
  gameStarted: boolean;
  availableJailCardIds: number[];
}
