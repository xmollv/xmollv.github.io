// Shows the App Store button in the header once the one in the page heading scrolls under the header.
const headingButton = document.querySelector('.page-heading .button');
const headerHeight = 68;
new IntersectionObserver(([entry]) => {
    const scrolledPast = !entry.isIntersecting && entry.boundingClientRect.top < headerHeight;
    document.body.classList.toggle('header-button-visible', scrolledPast);
}, { rootMargin: '-' + headerHeight + 'px 0px 0px 0px' }).observe(headingButton);
