import {randomInt} from 'crypto';
import type {Action,GameState,Player} from './types.js';
export const rollDice=():[number,number]=>[randomInt(1,7),randomInt(1,7)]; // server-only, CSPRNG
export function createGame(seats:{id:string;name:string;character:string}[],cash=1500):GameState{
 const players:Player[]=seats.map(s=>({...s,cash,pos:0,jail:0,jailCards:0,bankrupt:false,connected:true}));
 return {version:0,players,turn:0,phase:'roll',doubles:0,dice:null,owned:{},log:['Game started']};
}
/** Pure reducer. Validate everything here; the client is never trusted. Returns new state or throws. */
export function apply(s:GameState,playerId:string,a:Action):GameState{
 const me=s.players[s.turn]; if(!me||me.id!==playerId) throw new Error('Not your turn');
 const n:GameState=structuredClone(s); n.version++;
 switch(a.t){
  case 'roll':{ if(s.phase!=='roll') throw new Error('Cannot roll now');
   const d=rollDice(); n.dice=d; const p=n.players[n.turn]; const dbl=d[0]===d[1]; n.doubles=dbl?n.doubles+1:0;
   if(n.doubles===3){p.pos=10;p.jail=3;n.doubles=0;n.phase='end';n.log.push(`${p.name} rolled 3 doubles: jail`);break}
   const to=(p.pos+d[0]+d[1])%40; if(to<p.pos)p.cash+=200; p.pos=to; n.phase='resolve';
   // TODO: resolve landing (buy/rent/tax/cards/go-to-jail) and jail roll rules
   break}
  // TODO: buy, auction, bid, build (even-build), sell, mortgage, unmortgage, trade (atomic), jailPay, jailCard, end (+doubles extra turn), bankruptcy, victory
  default: throw new Error('Not implemented: '+a.t);
 }
 return n;
}
