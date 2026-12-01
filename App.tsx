import {motion} from 'framer-motion';import {button,card} from './motion/variants';
// TODO: routes Home/Play/Rooms/Friends/Profile/Stats/History/Settings, nav rail, Board, panels, chat, trade UI
export default function App(){return(
<main className="min-h-screen grid place-items-center p-6">
 <motion.section variants={card} initial="hidden" animate="show" className="surface rounded-jelly p-10 text-center max-w-md w-full">
  <h1 className="text-4xl font-extrabold">Neon Monopoly</h1>
  <p className="text-ink2 mt-2">Scaffold ready.</p>
  <motion.button {...button} className="mt-6 px-8 py-3 rounded-pill bg-blurple font-bold neon-active">Play</motion.button>
 </motion.section></main>)}
