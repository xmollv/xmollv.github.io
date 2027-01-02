// Shrinks the header in browsers that can't run its CSS animation from the scroll position.
if (!CSS.supports('animation-timeline: scroll()')) {
    const intro = document.querySelector('.intro');
    const updateShrink = () => {
        const distance = -parseFloat(getComputedStyle(intro).top);
        const shrink = Math.min(Math.max(window.scrollY / distance, 0), 1);
        intro.style.setProperty('--shrink', shrink);
    };
    window.addEventListener('scroll', updateShrink, { passive: true });
    window.addEventListener('resize', updateShrink);
    updateShrink();
}
