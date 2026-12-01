export type TileType='go'|'property'|'rail'|'utility'|'chance'|'chest'|'tax'|'jail'|'parking'|'gotojail';
export interface Tile{i:number;name:string;type:TileType;group?:string;price?:number;houseCost?:number;rent?:number[];amount?:number}
export interface Player{id:string;name:string;character:string;cash:number;pos:number;jail:number;jailCards:number;bankrupt:boolean;connected:boolean}
export interface Owned{owner:string;houses:number;mortgaged:boolean}
export type Phase='roll'|'buy'|'auction'|'resolve'|'end'|'over';
export interface GameState{version:number;players:Player[];turn:number;phase:Phase;doubles:number;dice:[number,number]|null;owned:Record<number,Owned>;log:string[];winner?:string}
export type Action={t:'roll'}|{t:'buy'}|{t:'auction'}|{t:'bid';amount:number}|{t:'build';tile:number}|{t:'sell';tile:number}|{t:'mortgage';tile:number}|{t:'unmortgage';tile:number}|{t:'trade';offer:unknown}|{t:'jailPay'}|{t:'jailCard'}|{t:'end'};
