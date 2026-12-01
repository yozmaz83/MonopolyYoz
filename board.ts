import type {Tile} from './types.js';
type T=Omit<Tile,'i'>;
const P=(name:string,group:string,price:number,houseCost:number,rent:number[]):T=>({name,type:'property',group,price,houseCost,rent});
const R=(name:string):T=>({name,type:'rail',group:'rail',price:200,rent:[25,50,100,200]});
const U=(name:string):T=>({name,type:'utility',group:'utility',price:150});
const S=(name:string,type:Tile['type'],amount?:number):T=>({name,type,amount});
const raw:T[]=[
S('GO','go'),P('Mediterranean Ave','brown',60,50,[2,10,30,90,160,250]),S('Community Chest','chest'),P('Baltic Ave','brown',60,50,[4,20,60,180,320,450]),S('Income Tax','tax',200),R('Reading Railroad'),
P('Oriental Ave','lightblue',100,50,[6,30,90,270,400,550]),S('Chance','chance'),P('Vermont Ave','lightblue',100,50,[6,30,90,270,400,550]),P('Connecticut Ave','lightblue',120,50,[8,40,100,300,450,600]),
S('Jail / Visiting','jail'),P('St. Charles Place','pink',140,100,[10,50,150,450,625,750]),U('Electric Company'),P('States Ave','pink',140,100,[10,50,150,450,625,750]),P('Virginia Ave','pink',160,100,[12,60,180,500,700,900]),
R('Pennsylvania Railroad'),P('St. James Place','orange',180,100,[14,70,200,550,750,950]),S('Community Chest','chest'),P('Tennessee Ave','orange',180,100,[14,70,200,550,750,950]),P('New York Ave','orange',200,100,[16,80,220,600,800,1000]),
S('Free Parking','parking'),P('Kentucky Ave','red',220,150,[18,90,250,700,875,1050]),S('Chance','chance'),P('Indiana Ave','red',220,150,[18,90,250,700,875,1050]),P('Illinois Ave','red',240,150,[20,100,300,750,925,1100]),
R('B&O Railroad'),P('Atlantic Ave','yellow',260,150,[22,110,330,800,975,1150]),P('Ventnor Ave','yellow',260,150,[22,110,330,800,975,1150]),U('Water Works'),P('Marvin Gardens','yellow',280,150,[24,120,360,850,1025,1200]),
S('Go To Jail','gotojail'),P('Pacific Ave','green',300,200,[26,130,390,900,1100,1275]),P('North Carolina Ave','green',300,200,[26,130,390,900,1100,1275]),S('Community Chest','chest'),P('Pennsylvania Ave','green',320,200,[28,150,450,1000,1200,1400]),
R('Short Line'),S('Chance','chance'),P('Park Place','darkblue',350,200,[35,175,500,1100,1300,1500]),S('Luxury Tax','tax',100),P('Boardwalk','darkblue',400,200,[50,200,600,1400,1700,2000])];
export const BOARD:Tile[]=raw.map((t,i)=>({...t,i}));
export const groupTiles=(g:string)=>BOARD.filter(t=>t.group===g).map(t=>t.i);
