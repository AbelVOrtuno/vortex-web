import { initVortex } from './modules/vortex.js';
import { initNavScrollSpy, initMobileMenu } from './modules/nav.js';
import { initLuxuryAnimations } from './modules/luxury-animations.js';

document.addEventListener('DOMContentLoaded', () => {

  const isEssential = document.body.classList.contains('tier-essential');

  initVortex(
    'vortex-canvas',
    isEssential ? 'essential' : 'home'
  );

  initVortex('business-vortex-canvas', 'business');
  initVortex('luxury-vortex-canvas', 'luxury');

  initNavScrollSpy();
  initMobileMenu();

  initLuxuryAnimations();
});