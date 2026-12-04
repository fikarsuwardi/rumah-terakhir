import './styles/main.css';
import { GameController } from './game/GameController';
import { CONTENT, buildContent, translatedRaw, type Content } from './core/content';
import { lang, setCurrentLang } from './i18n/lang';

/** Isi game menurut bahasa. Terjemahan Inggris dimuat terpisah; bila gagal, game tetap jalan dalam Bahasa Indonesia. */
async function contentForLang(): Promise<Content> {
  if (lang() !== 'en') return CONTENT;
  try {
    const { EN_FILES } = await import('./i18n/en');
    return buildContent(translatedRaw(EN_FILES));
  } catch (err) {
    console.error('Terjemahan gagal dimuat', err);
    setCurrentLang('id');
    document.documentElement.lang = 'id';
    return CONTENT;
  }
}

const root = document.getElementById('app');
if (!root) throw new Error('Elemen #app tidak ditemukan');
document.documentElement.lang = lang();
void contentForLang().then((content) => new GameController(root, content));
