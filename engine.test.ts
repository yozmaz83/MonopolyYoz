import {describe,it,expect} from 'vitest';import {createGame,apply} from './engine.js';import {BOARD} from './board.js';
const seats=[{id:'a',name:'A',character:'x'},{id:'b',name:'B',character:'y'}];
describe('engine',()=>{
 it('has 40 tiles',()=>expect(BOARD.length).toBe(40));
 it('rejects out-of-turn action',()=>expect(()=>apply(createGame(seats),'b',{t:'roll'})).toThrow());
 it('roll sets dice',()=>expect(apply(createGame(seats),'a',{t:'roll'}).dice).not.toBeNull());
});
