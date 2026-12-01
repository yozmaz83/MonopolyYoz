import {create} from 'zustand';
interface S{state:unknown|null;connected:boolean;set:(p:Partial<S>)=>void}
export const useGame=create<S>(set=>({state:null,connected:false,set:p=>set(p)}));
