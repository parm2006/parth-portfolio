import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import './styles/resume.css';
import { initBg3D } from './bg3d.js';
import { initAudio } from './audio.js';
import { bindMailLinks } from './contact.js';

initBg3D();
initAudio();
bindMailLinks();
