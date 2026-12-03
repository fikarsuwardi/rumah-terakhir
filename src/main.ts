import './styles/main.css';
import { GameController } from './game/GameController';

const root = document.getElementById('app');
if (!root) throw new Error('Elemen #app tidak ditemukan');
new GameController(root);
