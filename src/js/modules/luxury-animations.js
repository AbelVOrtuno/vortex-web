
export function initLuxuryAnimations() {

    // Solo ejecutar en VORTEX Luxury.
    if (!document.body.classList.contains('tier-luxury')) {
        return;
    }

    // Respetar las preferencias de movimiento del usuario.
    const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    if (prefersReducedMotion) {
        return;
    }

    const parallaxImages = document.querySelectorAll(
        '.luxury-project-card .project-image img'
    );

    let ticking = false;

    function updateParallax() {
        parallaxImages.forEach((image) => {
            const rect = image.getBoundingClientRect();
            const distance =
                (window.innerHeight / 2) -
                (rect.top + rect.height / 2);
            const movement = Math.max(
                -22,
                Math.min(12, distance * 0.05)
            );
            image.style.setProperty(
                '--luxury-parallax-y',
                `${movement}px`
            );
        });
        ticking = false;
    }

    function requestParallaxUpdate() {
        if (!ticking) {
            window.requestAnimationFrame(updateParallax);
            ticking = true;
        }
    }

    if (parallaxImages.length) {
        window.addEventListener(
            'scroll',
            requestParallaxUpdate,
            { passive: true }
        );
        window.addEventListener(
            'resize',
            requestParallaxUpdate,
            { passive: true }
        );
        updateParallax();
    }

    // Comprobar compatibilidad.
    if (!('IntersectionObserver' in window)) {
        return;
    }

    // Elementos que tendrán animaciones.
    const elements = [
        '.luxury-intro .section-heading',
        '.luxury-statement',
        '.luxury-solutions .section-heading',
        '.luxury-card',
        '.luxury-philosophy-content',
        '.luxury-philosophy-decoration',
        '.luxury-projects .section-heading',
        '.luxury-project-card', 
        '.luxury-contact-content',
        '.luxury-footer .footer-content',    
    ];

    const targets = document.querySelectorAll(
        elements.join(', ')
    );

    if (!targets.length) {
        return;
    }

    // Activar el sistema de animaciones.
    document.body.classList.add('luxury-motion-ready');

    // Preparar cada elemento.
    targets.forEach((element) => {
        element.setAttribute('data-luxury-reveal', '');
    });

    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {

        if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
        } else {
            entry.target.classList.remove('is-visible');
        }

        });
    }, {
        threshold: 0.15,
        rootMargin: '0px 0px -40px 0px'
    });


    // Activar la observación.
    targets.forEach((element) => {
        observer.observe(element);
    });

}
