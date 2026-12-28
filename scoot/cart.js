// The shopping cart character, ported from the app's CartArtwork, plus its sounds and effects.
const WEAR_NAMES = ['Shiny', 'Scratched', 'Dented', 'Rusty', 'Falling apart', 'On a skateboard'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const cartArtwork = (() => {
    const METAL = '#74866F', INK = '#33241F', RUBBER = '#57453E';
    const DROOP = [0, 0, 3, 5, 9, 13];
    const FADING = [0, 0.04, 0.14, 0.3, 0.42, 0.55];
    const DENT = [0, 0, 3.5, 5, 6.5, 6.5];

    const ellipse = (x, y, w, h, fill, opacity = 1) =>
        `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" opacity="${opacity}"/>`;
    const line = (d, color, width, opacity = 1) =>
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
    const paint = (hex, wear) => {
        const mix = (shift) => {
            const from = hex >> shift & 0xFF;
            return Math.round(from + ((0xA67B5E >> shift & 0xFF) - from) * FADING[wear]);
        };
        return `rgb(${mix(16)}, ${mix(8)}, ${mix(0)})`;
    };

    function food(mood) {
        if (mood !== 'filling' && mood !== 'full') return '';
        let art = `<g transform="translate(80 28) rotate(20)"><rect x="-6" y="-26" width="13" height="40" rx="6.5" fill="#E0A04E"/>`
            + line('M-2.5 -17L3.5 -14M-2.5 -9L3.5 -6', '#F7D08F', 2.4) + '</g>';
        if (mood === 'full') {
            art += ellipse(25, 9, 18, 24, '#7DBB5E') + ellipse(36, 5, 18, 28, '#5DA04C')
                + ellipse(51, 12, 22, 22, '#F6C445') + line('M62 13L64 7', '#5DA04C', 2.6);
        }
        return art;
    }

    function base(wear) {
        if (wear < 5) return line('M36 62L33 73L83 73', METAL, 5);
        return '<rect x="40" y="64" width="36" height="11" fill="#B4553B"/>'
            + line('M40 69.5L76 69.5M58 64L58 69.5', '#E3B9A0', 1.2)
            + line('M19 72L27 76L90 76L97 72', '#4E8FB8', 4.5);
    }

    function handle(wear) {
        const x = 5 + DROOP[wear] * 0.1, y = 15 + DROOP[wear];
        return line(`M${x} ${y}L16 15L24 34`, METAL, 5)
            + line(`M${x - 0.5} ${y}L${x + 5} ${y + (15 - y) * 0.45}`, RUBBER, 7);
    }

    function basket(wear, id) {
        const shape = 'M20 28L96 28L89.84 57.27A11 11 0 0 1 79.08 66L38.48 66A11 11 0 0 1 27.84 57.8Z';
        let rust = '';
        if (wear >= 3) {
            const spots = [[80, 50, 17, 17], [18, 30, 12, 10], [36, 60, 14, 9], [76, 60, 9, 6]];
            if (wear >= 4) spots.push([24, 42, 10, 13], [54, 60, 18, 9], [86, 34, 9, 11]);
            rust = spots.map(([x, y, w, h]) => ellipse(x, y, w, h, '#9A5A34', 0.75)
                + ellipse(x + w * 0.28, y + h * 0.28, w * 0.44, h * 0.44, '#6E3E24', 0.6)).join('');
        }
        return `<clipPath id="${id}"><path d="${shape}"/></clipPath><path d="${shape}" fill="${paint(0xF0694F, wear)}"/>`
            + `<g clip-path="url(#${id})"><rect y="59" width="100" height="10" fill="${paint(0xC9482F, wear)}" opacity="0.35"/>${rust}</g>`
            + line(`M19.5 28.5L72 28.5Q81 ${28.5 + DENT[wear] * 2} 90 28.5L94.5 28.5`, paint(0xFF8B73, wear), 9);
    }

    function damage(wear) {
        let art = '';
        if (wear >= 1) art += line('M80 38L87 46M84 37L89 42.5M31 57L38 61', '#FFE3D8', 1.4, 0.9);
        if (wear >= 2) {
            art += '<g transform="translate(32 40) rotate(-34)"><rect x="-8.5" y="-3.25" width="17" height="6.5" rx="2" fill="#F3CFA4"/>'
                + '<rect x="-3" y="-3.25" width="6" height="6.5" fill="#E3B27F"/>'
                + [[-1.5, -1.2], [1, -1.2], [-1.5, 1.2], [1, 1.2]].map(([x, y]) => ellipse(x - 0.3, y - 0.5, 1, 1, '#B98554')).join('') + '</g>';
        }
        if (wear >= 3) {
            art += '<g transform="translate(85 52) rotate(29)"><rect x="-10" y="-4" width="20" height="8" rx="2" fill="#B4BABD"/>'
                + line('M-6 -3L-4.5 3M-1 -3L0.5 3M4 -3L5.5 3', '#8E9699', 0.9) + '</g>';
        }
        if (wear >= 4) art += line('M41 33L38 38L41.5 40L37 45', '#5B2F1D', 1.7);
        if (wear === 5) {
            art += line('M27 25L31 77M91 25L85 77M27 25Q12 12 27 25M27 25C20 12 14 24 27 25M27 25C30 11 40 20 27 25', '#E9D8B0', 2.4);
        }
        return art;
    }

    const tooth = (x, y) => `<rect x="${x}" y="${y}" width="3.2" height="3.8" rx="0.8" fill="#FFF"/>`;

    function eyes(mood, wear, isBlinking) {
        return [47, 71].map((x) => {
            const isLeft = x < 59, y = 44;
            let art = ellipse(x + (isLeft ? -13 : 5), 48, 8, 5, paint(0xFFB3A0, wear));
            if (wear >= 3) {
                const side = isLeft ? 1 : -1;
                if (!isLeft) art += ellipse(x - 8, y - 8.5, 16, 17, '#6B4A86', 0.55);
                art += line(`M${x - 4.5 * side} ${y - 7}L${x + 3.5 * side} ${y - 10}`, INK, 2);
            }
            if (mood === 'asleep') return art + line(`M${x - 4} ${y}Q${x} ${y + 5} ${x + 4} ${y}`, INK, 2.6);
            if (mood === 'full') return art + line(`M${x - 4} ${y + 2}Q${x} ${y - 6} ${x + 4} ${y + 2}`, INK, 2.8);
            if (isBlinking) return art + line(`M${x - 4} ${y}L${x + 4} ${y}`, INK, 2.6);
            return art + ellipse(x - 3.8, y - 5, 7.6, 10, INK) + ellipse(x - 0.4, y - 3.8, 3, 3.6, '#FFF');
        }).join('');
    }

    function mouth(mood, wear, isTalking) {
        if (isTalking) return ellipse(54, 48, 10, 9, INK) + (wear >= 4 ? tooth(56, 48.5) : '');
        if (mood === 'asleep') return ellipse(57, 50, 4.5, 5, INK);
        if (mood === 'full') return `<path d="M52 48L66 48C66 60 52 60 52 48" fill="${INK}"/>` + ellipse(55.5, 52.5, 7, 4, '#FF8E8E');
        if (wear >= 4) return `<rect x="51.5" y="48.5" width="15" height="7.5" rx="3.7" fill="${INK}"/>` + tooth(54, 48.7) + tooth(61.5, 48.7);
        return mood === 'empty' ? line('M56 51Q59 53.5 62 51', INK, 2.4) : line('M54 49Q59 57 64 49', INK, 2.6);
    }

    function body({ mood, wear, isBlinking, isTalking, id }) {
        return food(mood) + base(wear) + handle(wear) + basket(wear, id) + damage(wear)
            + eyes(mood, wear, isBlinking) + mouth(mood, wear, isTalking);
    }

    // Wheels are drawn around the origin, so rotating them is a plain transform.
    function wheels(wear) {
        if (wear === 5) {
            const skate = ellipse(-6, -6, 12, 12, '#F6C445') + ellipse(-2.5, -2.5, 5, 5, RUBBER) + ellipse(-5, -0.8, 1.6, 1.6, '#C99A1E');
            return [{ x: 36, y: 83, radius: 6, art: skate }, { x: 80, y: 83, radius: 6, art: skate }];
        }
        const rubber = ellipse(-9, -9, 18, 18, RUBBER) + ellipse(-4.5, -4.5, 9, 9, '#F4E3C8') + line('M0 -3.5L0 3.5', METAL, 2);
        const potato = ellipse(-9, -6.8, 18, 13.6, '#C79A5B') + ellipse(-6, -5, 9, 5, '#DDB679')
            + [[-4, 2], [3.5, -2], [2, 3.5]].map(([x, y]) => ellipse(x, y, 1.8, 1.4, '#86602F')).join('');
        return [{ x: 41, y: 80, radius: 9, art: rubber }, { x: 77, y: 80, radius: 9, art: wear === 4 ? potato : rubber }];
    }

    return { body, wheels };
})();

class Cart {
    static count = 0;

    // The host holds the cart and, unless it's a decoration, its speech bubble.
    constructor(host, { mood = 'empty', wear = 0, isDecoration = false } = {}) {
        this.state = { mood, wear, isBlinking: false, isTalking: false, id: `basket-${Cart.count++}` };
        this.angle = 0;
        host.innerHTML = `<div class="cart-body"><svg viewBox="0 0 100 90"><g class="art"></g><g class="wheels"></g></svg>`
            + `<span class="snore">z</span><span class="snore">z</span><span class="fly">🪰</span><span class="fly">🪰</span></div>`
            + (isDecoration ? '' : '<div class="bubble"></div>');
        this.host = host;
        this.element = host.querySelector('.cart-body');
        this.bubble = host.querySelector('.bubble');
        this.drawWheels();
        this.draw();
        if (!isDecoration && !reducedMotion) this.blink();
    }

    get mood() { return this.state.mood; }
    get wear() { return this.state.wear; }

    draw() {
        this.host.querySelector('.art').innerHTML = cartArtwork.body(this.state);
        this.element.classList.toggle('asleep', this.state.mood === 'asleep');
        this.element.classList.toggle('has-flies', this.state.wear >= 4);
    }

    drawWheels() {
        this.wheels = cartArtwork.wheels(this.state.wear);
        this.host.querySelector('.wheels').innerHTML = this.wheels.map((wheel) => `<g>${wheel.art}</g>`).join('');
        this.roll(0);
    }

    setMood(mood) {
        if (mood === this.state.mood) return;
        this.state.mood = mood;
        this.draw();
    }

    setWear(wear) {
        if (wear === this.state.wear) return;
        this.state.wear = wear;
        this.drawWheels();
        this.draw();
    }

    // Spins the wheels to match the distance rolled, in pixels.
    roll(distance) {
        const scale = this.element.offsetWidth / 100 || 1;
        this.angle += distance / (this.wheels[0].radius * scale) * 180 / Math.PI;
        const groups = this.host.querySelector('.wheels').children;
        this.wheels.forEach((wheel, index) => {
            groups[index].setAttribute('transform', `translate(${wheel.x} ${wheel.y}) rotate(${this.angle % 360})`);
        });
    }

    blink() {
        setTimeout(() => {
            this.state.isBlinking = true;
            this.draw();
            setTimeout(() => {
                this.state.isBlinking = false;
                this.draw();
                this.blink();
            }, 130);
        }, 2000 + Math.random() * 3500);
    }

    say(text) {
        clearTimeout(this.silence);
        clearInterval(this.chatter);
        this.bubble.textContent = text;
        this.bubble.classList.add('visible');
        if (!reducedMotion) {
            this.bubble.animate([{ scale: 0.6 }, { scale: 1.06 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
        }
        if (this.state.mood !== 'asleep') {
            let syllables = Math.min(14, Math.ceil(text.length / 4));
            this.chatter = setInterval(() => {
                this.state.isTalking = --syllables > 0 && !this.state.isTalking;
                this.draw();
                if (syllables <= 0) clearInterval(this.chatter);
            }, 110);
        }
        this.silence = setTimeout(() => this.bubble.classList.remove('visible'), 2200 + text.length * 55);
    }

    get isSpeaking() { return this.bubble.classList.contains('visible'); }

    hop(height = 34) {
        if (reducedMotion) return;
        this.element.animate([
            { transform: 'scale(1.1, 0.86)', offset: 0.12 },
            { transform: `translateY(-${height}px) scale(0.94, 1.08) rotate(-5deg)`, offset: 0.45, easing: 'ease-in' },
            { transform: 'scale(1.12, 0.86)', offset: 0.8 },
            { transform: 'none' },
        ], { duration: 480, easing: 'ease-out' });
    }

    shake() {
        if (reducedMotion) return;
        this.element.animate([-7, 7, -5, 5, -2, 0].map((angle) => ({ transform: `rotate(${angle}deg)` })), { duration: 380 });
    }
}

const sounds = (() => {
    const buffers = {};
    let context;
    let isOn = false;

    // Browsers only allow audio after a tap, so everything loads on the first one.
    function start() {
        if (context) return;
        context = new AudioContext();
        for (const name of ['pop', 'squeak', 'success', 'tick']) {
            fetch(`/scoot/sounds/${name}.m4a`)
                .then((response) => response.arrayBuffer())
                .then((data) => context.decodeAudioData(data))
                .then((buffer) => { buffers[name] = buffer; })
                .catch(() => {});
        }
    }
    addEventListener('pointerup', start, { once: true });
    addEventListener('keydown', start, { once: true });

    function play(name) {
        if (!isOn || !buffers[name]) return;
        const source = context.createBufferSource();
        source.buffer = buffers[name];
        source.connect(context.destination);
        source.start();
    }

    function beep(type, from, to, duration, delay = 0) {
        if (!isOn || !context) return;
        const start = context.currentTime + delay;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, start);
        oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
        gain.gain.setValueAtTime(0.12, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + duration);
    }

    return {
        play,
        quack() {
            beep('sawtooth', 520, 260, 0.13);
            beep('sawtooth', 480, 220, 0.18, 0.16);
        },
        honk() {
            beep('square', 330, 310, 0.3);
            beep('square', 415, 390, 0.3);
        },
        clank() { beep('square', 190, 60, 0.2); },
        bindToggle(button) {
            button.addEventListener('click', () => {
                isOn = !isOn;
                button.textContent = isOn ? '🔊' : '🔇';
            });
        },
    };
})();

// Throws emoji up from a point and lets them fall.
function throwConfetti(x, y, emoji = ['🧀', '🍌', '🥑', '🍞', '🍓', '⭐️'], amount = 26) {
    if (reducedMotion) return;
    for (let index = 0; index < amount; index++) {
        const piece = document.createElement('span');
        piece.className = 'flying';
        piece.textContent = pick(emoji);
        document.body.append(piece);
        const drift = (Math.random() - 0.5) * Math.min(innerWidth, 900);
        const rise = 160 + Math.random() * 320;
        const turn = (Math.random() - 0.5) * 900;
        piece.animate([
            { transform: `translate(${x}px, ${y}px) scale(0.4)`, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
            { transform: `translate(${x + drift * 0.6}px, ${y - rise}px) rotate(${turn / 2}deg)`, offset: 0.4, easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)' },
            { transform: `translate(${x + drift}px, ${innerHeight + 60}px) rotate(${turn}deg)` },
        ], { duration: 1500 + Math.random() * 900 }).onfinish = () => piece.remove();
    }
}

// Tosses an emoji from an element into the basket.
function tossIntoCart(emoji, from, cart, onLanding) {
    if (reducedMotion) return onLanding();
    const start = from.getBoundingClientRect();
    const end = cart.element.getBoundingClientRect();
    const x1 = start.left + start.width / 2 - 20, y1 = start.top + start.height / 2 - 20;
    const x2 = end.left + end.width * 0.56 - 20, y2 = end.top + end.height * 0.15;
    const piece = document.createElement('span');
    piece.className = 'flying';
    piece.textContent = emoji;
    document.body.append(piece);
    const top = Math.min(y1, y2) - 90;
    piece.animate([
        { transform: `translate(${x1}px, ${y1}px)`, easing: 'cubic-bezier(0.2, 0.6, 0.5, 1)' },
        { transform: `translate(${(x1 + x2) / 2}px, ${top}px) rotate(200deg) scale(1.3)`, offset: 0.45, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)' },
        { transform: `translate(${x2}px, ${y2}px) rotate(400deg) scale(0.6)` },
    ], { duration: 650 }).onfinish = () => {
        piece.remove();
        onLanding();
    };
}
