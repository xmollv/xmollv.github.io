const APP_LINES = {
    arrivals: [
        'Back outside? I was having fun.',
        'One of my wheels has its own opinions. It still beats zigzagging.',
        'Two milks? Not on my watch.',
        'Feed me. I mean… add things to your list.',
        'Look, one hand! The other one is for samples.',
        "I don't wobble. I dance.",
        "That's the express lane!",
    ],
    pokes: [
        'Hey! That tickles.', 'Do I look like a basket to you?', 'HONK!', 'I brake for cheese.',
        "I know a trick. It's called rolling.", "Can you smell the bread? I can't. I have no nose.",
        'I have wheels, not a brain.', 'Blink twice if you have cheese.', "Nobody knows why there's a duck.",
    ],
    idle: [
        'Psst. Got any cheese? Asking for a cart.', 'So… do you come to this aisle often?',
        "No rush. I can't open doors anyway.", "I'm not begging. This is just my face.", 'Scroll. I dare you.',
    ],
    fast: ['WHEEEEE!', 'I HAVE NO BRAKES!', 'Wet floor! WET FLOOR!'],
    backwards: ['Beep. Beep. Beep.', 'Reversing! Mind your toes.', 'Did we forget the milk?'],
    ducks: [
        'You found a duck. Nobody knows why.', 'Another duck?!', 'They have a union now.',
        "Don't look it in the eye.", 'It has Pro. Just saying.', "That's all the ducks. I feel outnumbered.",
    ],
    wears: [
        'Look at me. I gleam.', "It's only a scratch. Well, three.", 'This plaster is load-bearing.',
        'That squeak? Jazz.', "My wheel is a potato. We don't talk about it.", "It's just string and hope in here.",
    ],
    food: {
        '🧀': "CHEESE! I mean… thank you. But also CHEESE!", '🥛': 'Milk! Just the one, right?', '🍞': 'Fresh bread! Allegedly.',
        '🍌': 'Bananas! Excellent taste.', '🥚': 'Eggs?! Now I have to drive carefully.', '🍫': 'More chocolate? No judgment. Some judgment.',
        '🥦': 'Broccoli. Who hurt you?', '🍅': "It's a fruit. I'll die on this hill.", '🍗': "Don't show the duck.",
        '🥑': 'Ripe for the next nine seconds.', '🌽': "I'm all ears.", '🍄': "You're sure about this one?",
        '🍝': 'Loose spaghetti. In a cart with holes. Bold.', '🐟': 'It winked at me.', '🍎': 'One a day keeps the duck away.',
    },
};

const root = document.documentElement;
const track = document.querySelector('.track');
const stops = [...document.querySelectorAll('.stop')];
const rider = document.querySelector('.rider');
const cart = new Cart(rider, { mood: 'asleep' });

let eaten = 0;
let currentStop = 0;
let lastActivity = performance.now();

function wake(isSpeaking = true) {
    lastActivity = performance.now();
    if (cart.mood !== 'asleep') return false;
    updateMood();
    cart.hop();
    if (!isSpeaking) return true;
    cart.say(wake.hasHappened ? 'I was dreaming about cheese.' : "I'M UP! Is that… breakfast?");
    wake.hasHappened = true;
    return true;
}

function updateMood() {
    cart.setMood(eaten === 0 ? 'empty' : eaten < 4 ? 'filling' : 'full');
}

function feed(emoji, from) {
    wake();
    sounds.play('pop');
    tossIntoCart(emoji, from, cart, () => {
        eaten++;
        document.querySelector('.cart-total').textContent = eaten;
        updateMood();
        cart.hop(18);
        cart.say(APP_LINES.food[emoji]);
    });
}

rider.addEventListener('click', () => {
    if (wake()) return;
    const line = pick(APP_LINES.pokes);
    cart.say(line);
    if (line === 'HONK!') sounds.honk(); else sounds.play('squeak');
    if (Math.random() < 0.5) cart.hop(); else cart.shake();
});

// Reacts once to each arrival. The demos hook into it to start when they come on screen.
const arrivalActions = {};

function arrive(index) {
    if (index === currentStop) return;
    const distance = index - currentStop;
    currentStop = index;
    if (distance < 0 && index > 0) cart.say(pick(APP_LINES.backwards));
    else if (distance > 1) cart.say(pick(APP_LINES.fast));
    else cart.say(APP_LINES.arrivals[index]);
    arrivalActions[index]?.();
}

setInterval(() => {
    const idle = performance.now() - lastActivity;
    if (document.hidden || cart.mood === 'asleep' || cart.isSpeaking) return;
    if (idle > 45000) {
        cart.setMood('asleep');
        cart.say('Zzz… cheese… zzz…');
    } else if (idle > 9000 && Math.random() < 0.12) {
        cart.say(pick(APP_LINES.idle));
    }
}, 1000);
addEventListener('pointerdown', () => { lastActivity = performance.now(); });

// MARK: Driving

// The road runs down one side of each stop and crosses to the other side between stops.
const scenery = document.querySelector('.scenery');
const road = document.querySelector('.road');
let width, height, trackHeight, cartWidth, crossing, bends, tops, startLevel;
let cartY = 0;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const ease = (progress) => progress * progress * (3 - 2 * progress);

// The bends are the middles of the crossings. The road is on the left before the first one.
const sideOf = (stop) => (stop % 2 ? width - bends.margin : bends.margin);

function roadX(y) {
    let stop = bends.findIndex((bend) => y < bend + crossing / 2);
    if (stop < 0) stop = bends.length;
    const progress = stop < bends.length ? clamp((y - bends[stop]) / crossing + 0.5, 0, 1) : 0;
    const from = sideOf(stop);
    const wobble = Math.sin(y / 70) * bends.wobble;
    return from + wobble + (progress ? (sideOf(stop + 1) - from) * ease(progress) : 0);
}

function roadPath(from, to) {
    let path = `M${roadX(from).toFixed(1)} ${from.toFixed(1)}`;
    for (let y = from + 4; y < to; y += 4) path += `L${roadX(y).toFixed(1)} ${y.toFixed(1)}`;
    return `${path}L${roadX(to).toFixed(1)} ${to.toFixed(1)}`;
}

function fitDemos() {
    for (const stop of stops) {
        const demo = stop.querySelector('.demo:not(.phone)');
        if (!demo) continue;
        demo.style.zoom = 1;
        const style = getComputedStyle(stop);
        const columns = style.gridTemplateColumns.split(' ').length;
        const freeWidth = (stop.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - parseFloat(style.columnGap) * (columns - 1)) / columns;
        demo.style.zoom = clamp(Math.min(freeWidth * 0.98 / demo.offsetWidth, height * 0.62 / demo.offsetHeight), 0.5, 1.5);
    }
}

function drawScenery() {
    const colors = stops.map((stop) => stop.style.getPropertyValue('--stop-sky').trim());
    const blend = crossing / 2 + cartWidth;
    track.style.background = `linear-gradient(${stops.map((_, index) => {
        const bottom = tops[index + 1] ?? trackHeight;
        return `${colors[index]} ${index ? tops[index] + blend / 2 : 0}px, ${colors[index]} ${bottom - blend}px`;
    }).join(', ')})`;

    let art = '';
    const night = tops[tops.length - 1];
    const scale = width < 700 ? 0.7 : 1;
    for (let cloud = 0; cloud * 330 + 120 < night - 200; cloud++) {
        const left = (cloud * 0.618 % 1) * (width + 60) - 90;
        art += `<g transform="translate(${left} ${cloud * 330 + 120}) scale(${scale})"><path d="M17 22H32A25 25 0 0 1 57 0H81A25 25 0 0 1 106 22H133A17 17 0 0 1 133 56H17A17 17 0 0 1 17 22Z"/></g>`;
    }
    for (let star = 0; star < 80; star++) {
        const y = night + crossing / 2 + (star * 0.5698 % 1) * (trackHeight - night - crossing / 2);
        art += `<circle class="star" cx="${star * 0.7549 % 1 * width}" cy="${y}" r="${0.8 + star % 3 * 0.5}"/>`;
    }
    scenery.innerHTML = art;
}

function layOut() {
    width = root.clientWidth;
    height = root.clientHeight;
    cartWidth = clamp(width * 0.1, 56, 124);
    crossing = clamp(height * 0.3, 130, 250);
    const edge = width < 700 ? 6 : 24;
    root.style.setProperty('--cart-width', `${cartWidth}px`);
    root.style.setProperty('--crossing', `${crossing}px`);
    root.style.setProperty('--road-side', `${edge + cartWidth + (width < 700 ? 12 : 32)}px`);
    fitDemos();
    trackHeight = track.offsetHeight;
    tops = stops.map((stop) => stop.offsetTop);
    bends = tops.slice(1);
    bends.margin = edge + cartWidth * 0.59;
    bends.wobble = width < 700 ? 3 : 9;
    startLevel = Math.max(height * 0.34, cartWidth + 90);

    drawScenery();
    const whole = roadPath(0, trackHeight - 40);
    road.innerHTML = `<path class="road-edge" d="${whole}"/><path class="road-line" d="${whole}"/>${stops.map(() => '<path class="road-done"/>').join('')}`;
    for (const { element, stop, share, size } of roadside) {
        const x = sideOf(stop) + (sideOf(stop + 1) - sideOf(stop)) * share;
        // Finds how far down the crossing the road reaches that point.
        let low = 0, high = 1;
        for (let step = 0; step < 20; step++) {
            const middle = (low + high) / 2;
            if (ease(middle) < share) low = middle; else high = middle;
        }
        element.style.setProperty('--size', `${size * (width < 700 ? 0.6 : 1)}px`);
        element.style.left = `${x - element.offsetWidth / 2}px`;
        element.style.top = `${bends[stop] + (low - 0.5) * crossing - element.offsetHeight + 4}px`;
    }
    fillRoad.level = undefined;
    drive();
}

// Paints the road green down to the cart. Only the stretches that change are redrawn.
function fillRoad(y) {
    const before = fillRoad.level ?? -1;
    fillRoad.level = y;
    road.querySelectorAll('.road-done').forEach((stretch, index) => {
        const top = tops[index], bottom = tops[index + 1] ?? trackHeight;
        if (before >= 0 && Math.max(before, y) < top || Math.min(before, y) > bottom) return;
        stretch.setAttribute('d', y > top ? roadPath(top, Math.min(y, bottom)) : '');
    });
}

// On narrow screens the bubble is above the cart, as centered as the screen's edges allow.
function placeBubble(x) {
    if (width >= 700) return;
    const half = cart.bubble.offsetWidth / 2;
    const center = clamp(x, half + 10, width - half - 10);
    rider.style.setProperty('--bubble-left', `${center - half - x + cartWidth * 0.59}px`);
    rider.style.setProperty('--tail-left', `${x - center + half - 8}px`);
}

// The further the scroll, the lower the cart is on the screen.
function drive() {
    const progress = clamp(scrollY / Math.max(1, trackHeight - innerHeight), 0, 1);
    const level = startLevel + (height - 40 - startLevel) * progress;
    const y = clamp(scrollY, 0, trackHeight) + level;
    const x = roadX(y);
    const slope = (roadX(y + 2) - roadX(y - 2)) / 4;
    const steepness = clamp((Math.abs(slope) - 0.6) / 1.5, 0, 1);
    const tilt = Math.sign(slope) * Math.min(0.3, Math.atan(1 / (Math.abs(slope) || 0.001))) * steepness;
    rider.style.transform = `translate3d(${x - cartWidth * 0.59}px, ${level - cartWidth * 0.89}px, 0)`;
    cart.element.style.rotate = `${tilt}rad`;

    // Halfway down each stop, it turns around to face the next crossing.
    const turns = tops.filter((top, index) => index && y > (top + (tops[index + 1] ?? trackHeight)) / 2).length;
    rider.classList.toggle('facing-left', turns % 2 === 1);
    rider.classList.toggle('on-right', x > width / 2);
    placeBubble(x);

    const step = y - cartY;
    cart.roll(Math.sign(step) * Math.hypot(step, x - roadX(cartY)));
    cartY = y;
    fillRoad(y);
}

let lastScroll = scrollY;
let pausing;

// Only a stop where the scroll slows down counts, not the ones it flies past.
function arriveInTheMiddle() {
    const middle = scrollY + innerHeight * 0.55;
    const index = Math.max(0, tops.filter((top) => top <= middle).length - 1);
    root.style.backgroundColor = stops[index].style.getPropertyValue('--stop-sky');
    arrive(index);
}

let isWaitingForFrame = false;
addEventListener('scroll', () => {
    wake(false);
    lastActivity = performance.now();
    clearTimeout(pausing);
    pausing = setTimeout(arriveInTheMiddle, 120);
    if (isWaitingForFrame) return;
    isWaitingForFrame = true;
    requestAnimationFrame(() => {
        isWaitingForFrame = false;
        if (Math.abs(scrollY - lastScroll) < 10) arriveInTheMiddle();
        lastScroll = scrollY;
        drive();
    });
}, { passive: true });

// MARK: Things by the road

// One food and one duck stand on each crossing.
const ROADSIDE = [['🥦', 104], ['🌽', 110], ['🥑', 96], ['🍞', 104], ['🍄', 96], ['🧀', 110]];
const DUCK_SIZE = 62;
const roadside = [];
let ducksFound = 0;

// The share is how far across the crossing it stands.
function scatter(emoji, stop, share, size, onTap) {
    const element = document.createElement('button');
    element.className = 'scatter';
    element.textContent = emoji;
    element.addEventListener('click', () => {
        onTap(element);
        element.classList.add('taken');
    }, { once: true });
    roadside.push({ element, stop, share, size });
    track.append(element);
}

ROADSIDE.forEach(([food, size], stop) => {
    scatter(food, stop, 0.76, size, (element) => feed(food, element));
    scatter('🦆', stop, stop % 2 ? 0.34 : 0.44, DUCK_SIZE, (element) => {
        wake();
        sounds.quack();
        cart.say(APP_LINES.ducks[ducksFound++]);
        document.querySelector('.duck-total').textContent = `${ducksFound}/${ROADSIDE.length}`;
        const box = element.getBoundingClientRect();
        throwConfetti(box.left, box.top, ['🦆', '🪶'], ducksFound === ROADSIDE.length ? 40 : 6);
    });
});

// MARK: Sort it once

{
    const ITEMS = [['🍌', 25, 118], ['🥑', 25, 62], ['🍞', 95, 66], ['🍗', 95, 122], ['🥛', 165, 92], ['🧀', 235, 62], ['☕️', 235, 122]];
    // Far across the store, back for what was missed, and far again to the checkout. Only the first aisle is walked twice.
    const ZIGZAG = roundedPath([
        [16, 178], [16, 18], [235, 18], [235, 160], [95, 160], [95, 26], [165, 26], [165, 169], [34, 169], [34, 10], [305, 10], [305, 168],
    ]);
    const AISLES = 'M25 178L25 26Q25 18 33 18L87 18Q95 18 95 26L95 160Q95 168 103 168L157 168Q165 168 165 160L165 26Q165 18 173 18L227 18Q235 18 235 26L235 160Q235 168 243 168L305 168';

    function roundedPath(points) {
        return points.map(([x, y], index) => {
            if (index === 0) return `M${x} ${y}`;
            if (index === points.length - 1) return `L${x} ${y}`;
            const towards = ([otherX, otherY]) => {
                const distance = Math.hypot(otherX - x, otherY - y);
                const cut = distance ? Math.min(6, distance / 2) / distance : 0;
                return `${x + (otherX - x) * cut} ${y + (otherY - y) * cut}`;
            };
            return `L${towards(points[index - 1])}Q${x} ${y} ${towards(points[index + 1])}`;
        }).join('');
    }

    const demo = document.querySelector('.floor-plan');
    const route = demo.querySelector('.route');
    const tinyCart = demo.querySelector('.tiny-cart');
    const steps = demo.querySelector('.steps');
    const button = demo.querySelector('.sort');
    let isSorted = false;
    let run = 0;

    demo.querySelector('.items').innerHTML = ITEMS.map(([emoji, x, y]) =>
        `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central">${emoji}</text>`).join('');
    tinyCart.innerHTML = cartArtwork.body({ mood: 'filling', wear: 0, isBlinking: false, isTalking: false, id: 'tiny-basket' })
        + cartArtwork.wheels(0).map((wheel) => `<g transform="translate(${wheel.x} ${wheel.y})">${wheel.art}</g>`).join('');

    function shop() {
        const thisRun = ++run;
        const length = route.getTotalLength();
        const total = isSorted ? 96 : 412;
        const duration = isSorted ? 3000 : 7000;
        const start = performance.now();
        function move(now) {
            if (thisRun !== run) return;
            const progress = reducedMotion ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
            const point = route.getPointAtLength(length * progress);
            tinyCart.setAttribute('transform', `translate(${point.x - 20} ${point.y - 26}) scale(0.38)`);
            steps.textContent = Math.round(total * progress);
            if (progress < 1) requestAnimationFrame(move);
        }
        requestAnimationFrame(move);
    }

    function setSorted(sorted) {
        isSorted = sorted;
        route.setAttribute('d', sorted ? AISLES : ZIGZAG);
        button.textContent = sorted ? 'Mess it up' : 'Sort it for me';
        shop();
    }

    button.addEventListener('click', () => {
        wake();
        setSorted(!isSorted);
        sounds.play(isSorted ? 'success' : 'tick');
        cart.say(isSorted ? 'Look at all those steps you saved!' : 'Again?! My wheels were just cooling down.');
    });
    setSorted(false);
    arrivalActions[1] = shop;
}

// MARK: Two shoppers

{
    const LIST = [['🍌', 'Bananas', 'butter'], ['🥛', 'Milk', 'sky'], ['🍞', 'Bread', 'peach'], ['🥛', 'Milk', 'sky'], ['🧀', 'Cheese', 'mint']];
    const lists = [...document.querySelectorAll('.mini-phone ul')];
    let isMerged = false;

    for (const [side, list] of lists.entries()) {
        LIST.forEach(([emoji, name, hue], index) => {
            const row = document.createElement('li');
            row.innerHTML = `<button class="row" style="--hue: var(--${hue})">${emoji} ${name}<b>1</b></button>`;
            row.firstChild.addEventListener('click', () => {
                wake();
                const isBought = row.firstChild.classList.toggle('bought');
                sounds.play(isBought ? 'pop' : 'tick');
                setTimeout(() => {
                    lists[1 - side].children[index].firstChild.classList.toggle('bought', isBought);
                    if (isBought) cart.say(pick(side ? ['They got it!', 'Teamwork. I did nothing.'] : ['Got it! They know already.', 'No need to text them.']));
                }, 350);
            });
            list.append(row);
        });
    }

    function merge() {
        if (isMerged) return;
        isMerged = true;
        for (const list of lists) {
            list.children[3].classList.add('merged');
            list.children[3].firstChild.disabled = true;
            list.children[1].querySelector('b').textContent = '2';
        }
        sounds.play('pop');
    }
    arrivalActions[2] = () => setTimeout(merge, 1300);
}

// MARK: The usuals

{
    const USUALS = [['🥛', 'Milk', 'sky'], ['🥚', 'Eggs', 'peach'], ['🧀', 'Cheese', 'butter'], ['🍞', 'Bread', 'peach'], ['🍅', 'Tomatoes', 'mint'], ['🍌', 'Bananas', 'butter'],
        ['🍗', 'Chicken', 'pink'], ['🥦', 'Broccoli', 'mint'], ['🍝', 'Pasta', 'butter'], ['🍫', 'Chocolate', 'lilac'], ['🐟', 'Salmon', 'sky'], ['🍎', 'Apples', 'pink']];
    const shelf = document.querySelector('.shelf');
    for (const [emoji, name, hue] of USUALS) {
        const button = document.createElement('button');
        button.style.setProperty('--hue', `var(--${hue})`);
        button.innerHTML = `<span>${emoji}</span>${name}`;
        button.addEventListener('click', () => feed(emoji, button.firstChild));
        shelf.append(button);
    }
}

// MARK: Lock Screen

{
    const NEXT = ['🍞 Bread', '🍗 Chicken', '🥛 Milk', '🫒 Olive oil', '☕️ Coffee', '🍫 Chocolate', '🧻 Toilet paper', '🧀 Cheese'];
    const container = document.querySelector('.activity-items');
    let left = [];

    function refill() {
        left = [...NEXT];
        show();
    }

    function show() {
        container.replaceChildren(...left.slice(0, 4).map((item) => {
            const button = document.createElement('button');
            button.textContent = item;
            button.addEventListener('click', () => {
                wake();
                left.splice(left.indexOf(item), 1);
                sounds.play(left.length ? 'pop' : 'success');
                show();
                if (left.length === 4) cart.say('Look at you, all thumbs. In a good way.');
                if (left.length) return;
                const box = container.getBoundingClientRect();
                throwConfetti(box.left + box.width / 2, box.top);
                cart.say("That's everything! To the checkout!");
                setTimeout(refill, 3500);
            });
            return button;
        }));
        if (!left.length) container.innerHTML = "<p>That's everything! 🎉</p>";
    }
    refill();
}

// MARK: Carts wear out

{
    const TRIPS = [0, 1, 3, 6, 10, 20];
    const COLORS = ['#4A8A4B', '#8DB04A', '#E5B93C', '#E58F3C', '#D9583F', '#8E3B2B'];
    const demo = document.querySelector('.garage');
    const patient = new Cart(demo.querySelector('.patient'), { mood: 'empty', isDecoration: true });
    const shopButton = demo.querySelector('.shop');
    const feedButton = demo.querySelector('.feed');

    function setWear(wear) {
        for (const each of [patient, cart]) each.setWear(wear);
        demo.querySelector('.wear-name').textContent = WEAR_NAMES[wear];
        demo.querySelector('.trips').textContent = `${TRIPS[wear]}${wear === 5 ? '+' : ''} ${wear === 1 ? 'trip' : 'trips'}`;
        demo.querySelector('.meter').style.setProperty('--meter', COLORS[wear]);
        [...demo.querySelectorAll('.meter i')].forEach((bar, index) => bar.classList.toggle('on', index <= 5 - wear));
        shopButton.disabled = wear === 5;
        shopButton.textContent = wear === 5 ? 'Have mercy' : 'Go shopping';
    }

    shopButton.addEventListener('click', () => {
        wake();
        setWear(cart.wear + 1);
        patient.shake();
        cart.shake();
        sounds.clank();
        cart.say(APP_LINES.wears[cart.wear]);
    });

    feedButton.addEventListener('click', () => {
        wake();
        const wasWorn = cart.wear > 0;
        setWear(0);
        patient.setMood('full');
        setTimeout(() => patient.setMood('empty'), 2500);
        patient.hop();
        cart.hop();
        sounds.play('success');
        const box = feedButton.getBoundingClientRect();
        throwConfetti(box.left + box.width / 2, box.top, ['🧀'], 34);
        cart.say(wasWorn ? 'CHEESE AVALANCHE! Is this heaven?' : "I'm already shiny. But don't stop.");
    });
    setWear(0);
}

// MARK: Checkout

arrivalActions[6] = () => {
    cart.hop();
    sounds.play('success');
    throwConfetti(innerWidth / 2, innerHeight * 0.6);
};

sounds.bindToggle(document.querySelector('.sound'));

layOut();
arriveInTheMiddle();
new ResizeObserver(layOut).observe(track);
new ResizeObserver(() => placeBubble(roadX(cartY))).observe(cart.bubble);
addEventListener('resize', layOut);
document.fonts.ready.then(layOut);
