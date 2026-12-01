import type {Variants,Transition} from 'framer-motion';
export const jelly:Transition={type:'spring',stiffness:420,damping:22,mass:.8};
export const button={whileHover:{scale:1.05,scaleY:1.03},whileTap:{scaleX:1.06,scaleY:.92},transition:jelly};
export const card:Variants={hidden:{opacity:0,scale:.94},show:{opacity:1,scale:1,transition:jelly},exit:{opacity:0,scale:.94,transition:{duration:.2}}};
export const modal:Variants={hidden:{opacity:0,scale:.94,y:12},show:{opacity:1,scale:1,y:0,transition:{...jelly,damping:18}},exit:{opacity:0,scale:.95,transition:{duration:.22}}};
export const tokenLand={y:[0,-14,0],scaleY:[1,1.08,.86,1],transition:{duration:.45}};
