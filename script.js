const canvas = document.getElementById('hero-canvas');
const context = canvas.getContext('2d', { alpha: false }); // Optimization: disable alpha if not needed
const loader = document.getElementById('loader');
const scrollContainer = document.querySelector('.scroll-container');
const stickyWrapper = document.querySelector('.sticky-wrapper');

// Config
const frameCount = 192;
const imgFolder = './carimg/';
const imgPrefix = 'frame_';
const imgExt = '.jpg';
const images = []; // Will store ImageBitmaps

// State
let scrollProgress = 0;
let currentFrameIndex = 0;
let targetFrameIndex = 0;
let animationFrameId;

// Performance: Limit DPI to max 2 for performance on ultra-high-res screens
const dpr = Math.min(window.devicePixelRatio || 1, 2);

// Preload Images
const preloadImages = () => {
    let loadedCount = 0;

    // Helper to check completion
    const checkLoad = () => {
        loadedCount++;
        if (loadedCount === frameCount) {
            init();
        }
    };

    for (let i = 0; i < frameCount; i++) {
        const img = new Image();
        const numberStr = i.toString().padStart(3, '0');
        img.src = `${imgFolder}${imgPrefix}${numberStr}${imgExt}`;

        // Optimizing standard image loading
        img.onload = checkLoad;
        img.onerror = () => {
            console.error(`Failed to load frame ${i}`);
            checkLoad();
        };
        images[i] = img;
    }
};

const init = () => {
    // Hide loader
    loader.classList.add('hidden');

    // Initial resize
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Start loop
    startAnimation();
};

// Resize Handling
const resizeCanvas = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;

    // Set actual backing store size
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    // Ensure CSS size matches window
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    // Scale context to match dpr
    context.scale(dpr, dpr);

    // Redraw immediately
    drawImage(currentFrameIndex);
};

// Draw Image with 'Cover' behavior
const drawImage = (index) => {
    const safeIndex = Math.min(frameCount - 1, Math.max(0, Math.round(index)));
    const img = images[safeIndex];

    // If image isn't loaded yet (or failed), skip
    if (!img) return;

    // Canvas logical dimensions (divided by dpr because we scaled the context)
    const cw = canvas.width / dpr;
    const ch = canvas.height / dpr;
    const iw = img.width;
    const ih = img.height;

    // Calculate scale to cover
    const scale = Math.max(cw / iw, ch / ih);

    // Center alignment
    const x = (cw - iw * scale) / 2;
    const y = (ch - ih * scale) / 2;

    // Use fast clear (no alpha)
    context.clearRect(0, 0, cw, ch);
    context.drawImage(img, x, y, iw * scale, ih * scale);
};

// Helper: Linear Interpolation
const lerp = (start, end, factor) => {
    return start + (end - start) * factor;
};

// Main Loop
const render = () => {
    // 1. Get Scroll Position
    // The scrollable distance is container height - viewport height
    const maxScroll = scrollContainer.offsetHeight - window.innerHeight;
    const scrollTop = window.scrollY;

    // 2. Calculate Progress (0 to 1)
    let progress = scrollTop / maxScroll;
    if (progress < 0) progress = 0;
    if (progress > 1) progress = 1;

    // 3. Map to Target Frame
    targetFrameIndex = progress * (frameCount - 1);

    // 4. Smooth Transition (Inertia)
    // 0.1 is slightly tighter/responsive than 0.08, reducing "floaty" lag
    const diff = targetFrameIndex - currentFrameIndex;

    // Micro-optimization: Stop rendering if we effectively reached the target
    if (Math.abs(diff) > 0.01) {
        currentFrameIndex += diff * 0.15; // Increased easing speed for responsiveness
        drawImage(currentFrameIndex);
    } else {
        // Snap to exact if very close (prevents micro-jitter)
        if (currentFrameIndex !== targetFrameIndex) {
            currentFrameIndex = targetFrameIndex;
            drawImage(currentFrameIndex);
        }
    }

    // 6. Loop
    animationFrameId = requestAnimationFrame(render);
};

const startAnimation = () => {
    if (!animationFrameId) {
        render();
    }
};

// Start
preloadImages();
