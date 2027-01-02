// Shrinks the header as the page scrolls: --shrink goes from 0 (full size) to 1 (compact, stuck to the top).
const intro = document.querySelector('.intro');
const updateShrink = () => {
    const distance = -parseFloat(getComputedStyle(intro).top);
    const shrink = Math.min(Math.max(window.scrollY / distance, 0), 1);
    intro.style.setProperty('--shrink', shrink);
};
window.addEventListener('scroll', updateShrink, { passive: true });
window.addEventListener('resize', updateShrink);
updateShrink();
