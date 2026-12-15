document.addEventListener('DOMContentLoaded', () => {
    // ----- Live Event Countdowns -----
    (function initCountdowns() {
        function pad2(n) {
            return String(Math.max(0, n)).padStart(2, '0');
        }

        function createCountdown(selector, startUtc, endUtc) {
            const roots = document.querySelectorAll(selector);
            if (!roots.length) return;

            const START = new Date(startUtc);
            const END = new Date(endUtc);

            function render() {
                const now = new Date();
                roots.forEach((root) => {
                    const units = root.querySelector('.countdown-units');
                    const sub = root.querySelector('.festival-countdown-sub');
                    const liveMsg = root.querySelector('[data-cd-live]');
                    const endedMsg = root.querySelector('[data-cd-ended]');
                    const heading = root.querySelector('.festival-countdown-heading');

                    if (now >= END) {
                        if (units) units.hidden = true;
                        if (sub) sub.hidden = true;
                        if (liveMsg) liveMsg.hidden = true;
                        if (endedMsg) endedMsg.hidden = false;
                        if (heading) heading.hidden = true;
                        root.classList.add('countdown--ended');
                        return;
                    }

                    if (now >= START) {
                        if (units) units.hidden = true;
                        if (sub) sub.hidden = true;
                        if (liveMsg) liveMsg.hidden = false;
                        if (endedMsg) endedMsg.hidden = true;
                        if (heading) heading.hidden = true;
                        root.classList.add('countdown--live');
                        return;
                    }

                    if (units) units.hidden = false;
                    if (sub) sub.hidden = false;
                    if (liveMsg) liveMsg.hidden = true;
                    if (endedMsg) endedMsg.hidden = true;
                    if (heading) heading.hidden = false;
                    root.classList.remove('countdown--live', 'countdown--ended');

                    let ms = START - now;
                    const sec = Math.floor(ms / 1000) % 60;
                    const min = Math.floor(ms / 60000) % 60;
                    const hr = Math.floor(ms / 3600000) % 24;
                    const day = Math.floor(ms / 86400000);

                    const dEl = root.querySelector('[data-cd-days]');
                    const hEl = root.querySelector('[data-cd-hours]');
                    const mEl = root.querySelector('[data-cd-minutes]');
                    const sEl = root.querySelector('[data-cd-seconds]');
                    if (dEl) dEl.textContent = String(day);
                    if (hEl) hEl.textContent = pad2(hr);
                    if (mEl) mEl.textContent = pad2(min);
                    if (sEl) sEl.textContent = pad2(sec);
                });
            }

            render();
            setInterval(render, 1000);
        }

        // Festival gates open: Saturday, June 5, 2027, 11:00 AM CDT (June 5 16:00:00 UTC) to 9:00 PM CDT (June 6 02:00:00 UTC)
        createCountdown('[data-festival-countdown]', '2027-06-05T16:00:00Z', '2027-06-06T02:00:00Z');
    })();

    // ----- Cultural Memories slideshow (rotates every 3 seconds) -----
    (function initGallerySlideshow() {
        const root = document.querySelector('[data-gallery-slideshow]');
        if (!root) return;

        const slides = Array.from(root.querySelectorAll('.gallery-slide'));
        if (slides.length <= 1) return;

        let idx = slides.findIndex((s) => s.classList.contains('is-active'));
        if (idx < 0) idx = 0;

        function show(nextIndex) {
            slides.forEach((slide, i) => {
                slide.classList.toggle('is-active', i === nextIndex);
            });
        }

        setInterval(() => {
            idx = (idx + 1) % slides.length;
            show(idx);
        }, 3000);
    })();

    // Set Footer Year
    const yearElement = document.getElementById('year');
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // Hamburger Mobile Menu Toggle
    const hamburger = document.getElementById('hamburger');
    const navLinksList = document.getElementById('nav-links');

    if (hamburger && navLinksList) {
        let backdrop = document.querySelector('.nav-backdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.className = 'nav-backdrop';
            backdrop.style.display = 'none';
            document.body.appendChild(backdrop);
        }

        const closeMenu = () => {
            navLinksList.classList.remove('nav-active');
            hamburger.classList.remove('toggle');
            hamburger.setAttribute('aria-expanded', 'false');
            backdrop.classList.remove('nav-backdrop--active');
            backdrop.style.display = 'none';
            document.body.classList.remove('nav-open');
        };

        const toggleMenu = () => {
            const isOpen = navLinksList.classList.toggle('nav-active');
            hamburger.classList.toggle('toggle', isOpen);
            hamburger.setAttribute('aria-expanded', String(isOpen));
            backdrop.classList.toggle('nav-backdrop--active', isOpen);
            backdrop.style.display = isOpen ? 'block' : 'none';
            document.body.classList.toggle('nav-open', isOpen);
        };

        hamburger.addEventListener('click', toggleMenu);
        hamburger.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleMenu();
            }
        });
        backdrop.addEventListener('click', closeMenu);

        // Close menu when a link is clicked
        const navItems = navLinksList.querySelectorAll('a');
        navItems.forEach(item => {
            item.addEventListener('click', () => {
                closeMenu();
            });
        });

        // Close menu when Escape key is pressed
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && navLinksList.classList.contains('nav-active')) {
                closeMenu();
            }
        });
    }

    /* 
     * --- GOOGLE SHEETS INTEGRATION (A.N.T Layer 3 Example) ---
     * In Phase 5, the operator will publish a Google Sheet as CSV.
     * We will drop the URL here.
     * 

    const sheetURL = "https://docs.google.com/spreadsheets/d/e/2PACX-xxxxxx/pub?output=csv";
    
    fetch(sheetURL)
        .then(res => res.text())
        .then(csvText => {
            // Parser logic here to convert CSV into event objects
            // then dynamically generate HTML for #events-grid
        })
        .catch(err => console.error("Could not load events", err));
    */

    // Smooth scroll for same-page anchor links only
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            // Only intercept pure hash links (#section), not cross-page links (page.html#section)
            if (href && href.startsWith('#') && href.length > 1) {
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    // Small delay to allow mobile navigation drawer dismissal and body scroll unlock
                    setTimeout(() => {
                        target.scrollIntoView({
                            behavior: 'smooth'
                        });
                    }, 60);
                }
            }
        });
    });

    // =========================================
    // SECURITY: 3-Phase Form Protection Helper
    // =========================================

    /**
     * Strip HTML tags client-side without mangling valid punctuation (&, ').
     * Server-side sanitization and validation also run on every endpoint.
     */
    function sanitizeInput(str) {
        return String(str || '').replace(/<[^>]*>/g, '');
    }

    // Rate-limiting: prevent form spam (1 submission per 30 seconds)
    const RATE_LIMIT_MS = 30000;

    // Phase 3: Cloudflare Turnstile loader (auto-activates when configured on server)
    const turnstileState = {
        siteKey: null,
        scriptLoading: false,
        scriptReady: false,
        widgets: new Map(), // slotName -> { widgetId, token, el }
        pendingSlots: []
    };

    function renderTurnstileSlot(slotEl) {
        if (!slotEl || !turnstileState.siteKey || !window.turnstile) return;
        const slotName = slotEl.getAttribute('data-turnstile-slot') || 'default';
        if (turnstileState.widgets.has(slotName)) return;

        const entry = { widgetId: null, token: '', el: slotEl };
        turnstileState.widgets.set(slotName, entry);

        entry.widgetId = window.turnstile.render(slotEl, {
            sitekey: turnstileState.siteKey,
            theme: 'dark',
            callback: function (token) {
                entry.token = token;
            },
            'expired-callback': function () {
                entry.token = '';
            },
            'error-callback': function () {
                entry.token = '';
            }
        });
    }

    function resetTurnstileSlot(slotName) {
        const entry = turnstileState.widgets.get(slotName);
        if (!entry) return;
        entry.token = '';
        if (window.turnstile && entry.widgetId !== null) {
            try {
                window.turnstile.reset(entry.widgetId);
            } catch (_err) {
                // ignore reset errors if widget not mounted
            }
        }
    }

    function getTurnstileToken(slotName) {
        if (!turnstileState.siteKey) return { required: false, token: '' };
        const entry = turnstileState.widgets.get(slotName);
        return { required: true, token: entry ? entry.token : '' };
    }

    (function initTurnstileIfConfigured() {
        const slots = Array.from(document.querySelectorAll('[data-turnstile-slot]'));
        if (!slots.length) return;

        fetch('/api/security-config', { method: 'GET', cache: 'no-store' })
            .then((res) => (res.ok ? res.json() : {}))
            .then((cfg) => {
                if (!cfg || !cfg.turnstileSiteKey) return;
                turnstileState.siteKey = cfg.turnstileSiteKey;
                turnstileState.pendingSlots = slots;

                if (window.turnstile) {
                    turnstileState.scriptReady = true;
                    slots.forEach(renderTurnstileSlot);
                    return;
                }

                if (turnstileState.scriptLoading) return;
                turnstileState.scriptLoading = true;

                const script = document.createElement('script');
                script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
                script.async = true;
                script.defer = true;
                script.onload = function () {
                    turnstileState.scriptReady = true;
                    turnstileState.pendingSlots.forEach(renderTurnstileSlot);
                };
                document.head.appendChild(script);
            })
            .catch(() => {
                // Phase 1 & Phase 2 protections remain active even if config lookup fails
            });
    })();

    /**
     * Attach Phase 1 behavioral signals (timing + interaction + honeypot) to a form.
     */
    function attachFormSecurity(formEl, slotName) {
        const state = {
            loadedAt: Date.now(),
            interacted: false
        };

        const markInteracted = () => {
            state.interacted = true;
        };

        ['focusin', 'keydown', 'input', 'change', 'pointerdown'].forEach((evt) => {
            formEl.addEventListener(evt, markInteracted, { passive: true });
        });

        return {
            resetTimer() {
                state.loadedAt = Date.now();
                state.interacted = false;
                resetTurnstileSlot(slotName);
            },
            collect() {
                const hpInput = formEl.querySelector('input[name="company_website"]');
                const turnstile = getTurnstileToken(slotName);
                return {
                    company_website: hpInput ? hpInput.value : '',
                    _formLoadedAt: state.loadedAt,
                    _interacted: state.interacted,
                    turnstileToken: turnstile.token,
                    turnstileRequired: turnstile.required
                };
            }
        };
    }

    let lastSubmitTime = 0;

    const contactForm = document.getElementById('custom-contact-form');
    if (contactForm) {
        const contactSecurity = attachFormSecurity(contactForm, 'contact');

        contactForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            // Rate limit check
            const now = Date.now();
            if (now - lastSubmitTime < RATE_LIMIT_MS) {
                const wait = Math.ceil((RATE_LIMIT_MS - (now - lastSubmitTime)) / 1000);
                alert('Please wait ' + wait + ' seconds before submitting again.');
                return;
            }

            // Sanitize all inputs
            const name = sanitizeInput(document.getElementById('name').value.trim());
            const email = sanitizeInput(document.getElementById('email').value.trim());
            const subject = sanitizeInput(document.getElementById('subject').value.trim());
            const message = sanitizeInput(document.getElementById('message').value.trim());

            // Basic validation
            if (!name || !email || !message) {
                alert('Please fill in all required fields.');
                return;
            }

            // Email format validation
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                alert('Please enter a valid email address.');
                return;
            }

            const security = contactSecurity.collect();
            if (security.turnstileRequired && !security.turnstileToken) {
                alert('Please complete the security check before submitting.');
                return;
            }

            lastSubmitTime = now;

            const submitBtn = contactForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn ? submitBtn.textContent : 'Send Message';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Sending...';
            }

            try {
                const response = await fetch('/api/contact', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        name,
                        email,
                        subject,
                        message,
                        company_website: security.company_website,
                        _formLoadedAt: security._formLoadedAt,
                        _interacted: security._interacted,
                        turnstileToken: security.turnstileToken
                    })
                });

                const payload = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(payload.error || 'Unable to send your message right now.');
                }

                const successView = document.getElementById('contact-success');
                if (successView) {
                    contactForm.style.display = 'none';
                    successView.style.display = 'block';
                } else {
                    alert('Thank you for your message! We will get back to you soon.');
                }
                contactForm.reset();
                contactSecurity.resetTimer();
            } catch (err) {
                resetTurnstileSlot('contact');
                const msg = err && err.message ? err.message : 'Unable to send your message right now.';
                alert(msg + ' Please try again in a moment.');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalBtnText;
                }
            }
        });
    }

    // =========================================
    // PARADE REGISTRATION MODAL
    // =========================================
    const paradeModal = document.getElementById('parade-modal');
    const openParadeBtn = document.getElementById('open-parade-modal');
    const closeParadeBtn = document.getElementById('close-parade-modal');
    const paradeForm = document.getElementById('parade-registration-form');
    const groupFields = document.getElementById('group-fields');
    const paradeSecurity = paradeForm ? attachFormSecurity(paradeForm, 'parade') : null;

    function openParadeModal() {
        if (!paradeModal) return;
        paradeModal.classList.add('is-open');
        paradeModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        if (paradeSecurity) paradeSecurity.resetTimer();
    }

    function closeParadeModal() {
        if (!paradeModal) return;
        paradeModal.classList.remove('is-open');
        paradeModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        
        // Reset form and UI state after closing animation
        setTimeout(() => {
            if (paradeForm) {
                paradeForm.reset();
                paradeForm.style.display = 'block';
            }
            const successView = document.getElementById('parade-success');
            if (successView) successView.style.display = 'none';
            if (groupFields) groupFields.style.display = 'none';
            if (paradeSecurity) paradeSecurity.resetTimer();
        }, 300);
    }

    if (openParadeBtn) {
        openParadeBtn.addEventListener('click', openParadeModal);
    }

    if (closeParadeBtn) {
        closeParadeBtn.addEventListener('click', closeParadeModal);
    }

    const closeSuccessBtn = document.getElementById('close-success-btn');
    if (closeSuccessBtn) {
        closeSuccessBtn.addEventListener('click', closeParadeModal);
    }

    // Close on overlay click (not modal body)
    if (paradeModal) {
        paradeModal.addEventListener('click', function (e) {
            if (e.target === paradeModal) closeParadeModal();
        });
    }

    // Close on Escape key
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && paradeModal && paradeModal.classList.contains('is-open')) {
            closeParadeModal();
        }
    });

    // Toggle group fields based on radio selection
    if (paradeForm && groupFields) {
        const radios = paradeForm.querySelectorAll('input[name="registrationType"]');
        radios.forEach(function (radio) {
            radio.addEventListener('change', function () {
                if (this.value === 'group') {
                    groupFields.style.display = 'block';
                    document.getElementById('parade-org-name').required = true;
                } else {
                    groupFields.style.display = 'none';
                    document.getElementById('parade-org-name').required = false;
                }
            });
        });
    }

    // Auto-open modal if coming from membership page with #open-parade
    if (window.location.hash === '#open-parade' && paradeModal) {
        setTimeout(openParadeModal, 400);
    }

    // Parade form submission
    let paradeLastSubmitTime = 0;
    if (paradeForm && paradeSecurity) {
        paradeForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const now = Date.now();
            if (now - paradeLastSubmitTime < RATE_LIMIT_MS) {
                const wait = Math.ceil((RATE_LIMIT_MS - (now - paradeLastSubmitTime)) / 1000);
                alert('Please wait ' + wait + ' seconds before submitting again.');
                return;
            }

            const firstName = sanitizeInput(document.getElementById('parade-first-name').value.trim());
            const lastName = sanitizeInput(document.getElementById('parade-last-name').value.trim());
            const email = sanitizeInput(document.getElementById('parade-email').value.trim());
            const phone = sanitizeInput(document.getElementById('parade-phone').value.trim());
            const registrationType = paradeForm.querySelector('input[name="registrationType"]:checked').value;
            const orgName = sanitizeInput((document.getElementById('parade-org-name').value || '').trim());
            const groupSize = sanitizeInput((document.getElementById('parade-group-size').value || '').trim());

            if (!firstName || !lastName || !email || !phone) {
                alert('Please fill in all required fields.');
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                alert('Please enter a valid email address.');
                return;
            }

            if (registrationType === 'group' && !orgName) {
                alert('Please enter your organization or band name.');
                return;
            }

            const security = paradeSecurity.collect();
            if (security.turnstileRequired && !security.turnstileToken) {
                alert('Please complete the security check before submitting.');
                return;
            }

            paradeLastSubmitTime = now;

            const submitBtn = document.getElementById('parade-submit-btn');
            const originalText = submitBtn ? submitBtn.textContent : 'Submit Registration';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Submitting...';
            }

            try {
                const response = await fetch('/api/parade-registration', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        firstName,
                        lastName,
                        email,
                        phone,
                        registrationType,
                        orgName,
                        groupSize,
                        company_website: security.company_website,
                        _formLoadedAt: security._formLoadedAt,
                        _interacted: security._interacted,
                        turnstileToken: security.turnstileToken
                    })
                });

                const payload = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(payload.error || 'Unable to submit registration right now.');
                }

                // Show success state
                paradeForm.style.display = 'none';
                document.getElementById('parade-success').style.display = 'block';
                paradeSecurity.resetTimer();
            } catch (err) {
                resetTurnstileSlot('parade');
                const msg = err && err.message ? err.message : 'Unable to submit registration right now.';
                alert(msg + ' Please try again in a moment.');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }
            }
        });
    }

    // =========================================
    // MEMBERSHIP MODAL
    // =========================================
    const membershipModal = document.getElementById('membership-modal');
    const openMembershipBtn = document.getElementById('open-membership-modal');
    const closeMembershipBtns = [
        document.getElementById('close-membership-modal'),
        document.getElementById('close-member-success-btn')
    ];
    const membershipForm = document.getElementById('membership-registration-form');
    const membershipFormView = document.getElementById('membership-form-view');
    const membershipSuccessView = document.getElementById('membership-success');
    const membershipSecurity = membershipForm ? attachFormSecurity(membershipForm, 'membership') : null;

    function openMembershipModal() {
        if (!membershipModal) return;
        membershipModal.classList.add('is-open');
        membershipModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        if (membershipSecurity) membershipSecurity.resetTimer();
    }

    function closeMembershipModal() {
        if (!membershipModal) return;
        membershipModal.classList.remove('is-open');
        membershipModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        
        setTimeout(() => {
            if (membershipForm) membershipForm.reset();
            if (membershipFormView) membershipFormView.style.display = 'block';
            if (membershipSuccessView) membershipSuccessView.style.display = 'none';
            if (membershipSecurity) membershipSecurity.resetTimer();
        }, 300);
    }

    if (openMembershipBtn) {
        openMembershipBtn.addEventListener('click', openMembershipModal);
    }

    closeMembershipBtns.forEach(btn => {
        if (btn) btn.addEventListener('click', closeMembershipModal);
    });

    if (membershipModal) {
        membershipModal.addEventListener('click', function (e) {
            if (e.target === membershipModal) closeMembershipModal();
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && membershipModal && membershipModal.classList.contains('is-open')) {
            closeMembershipModal();
        }
    });

    let membershipLastSubmitTime = 0;
    if (membershipForm && membershipSecurity) {
        membershipForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const now = Date.now();
            if (now - membershipLastSubmitTime < RATE_LIMIT_MS) {
                const wait = Math.ceil((RATE_LIMIT_MS - (now - membershipLastSubmitTime)) / 1000);
                alert('Please wait ' + wait + ' seconds before submitting again.');
                return;
            }

            const firstName = sanitizeInput(document.getElementById('member-first-name').value.trim());
            const lastName = sanitizeInput(document.getElementById('member-last-name').value.trim());
            const email = sanitizeInput(document.getElementById('member-email').value.trim());
            const phone = sanitizeInput(document.getElementById('member-phone').value.trim());
            const planEl = document.getElementById('member-plan');
            const membershipPlan = sanitizeInput(planEl.options[planEl.selectedIndex].value);

            if (!firstName || !lastName || !email || !phone || !membershipPlan) {
                alert('Please fill in all required fields.');
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                alert('Please enter a valid email address.');
                return;
            }

            const security = membershipSecurity.collect();
            if (security.turnstileRequired && !security.turnstileToken) {
                alert('Please complete the security check before submitting.');
                return;
            }

            membershipLastSubmitTime = now;

            const submitBtn = document.getElementById('member-submit-btn');
            const originalText = submitBtn ? submitBtn.textContent : 'Submit Application';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Submitting...';
            }

            try {
                const response = await fetch('/api/membership-registration', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        firstName,
                        lastName,
                        email,
                        phone,
                        membershipPlan,
                        company_website: security.company_website,
                        _formLoadedAt: security._formLoadedAt,
                        _interacted: security._interacted,
                        turnstileToken: security.turnstileToken
                    })
                });

                const payload = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(payload.error || 'Unable to submit application right now.');
                }

                // Show success state
                if (membershipFormView) membershipFormView.style.display = 'none';
                if (membershipSuccessView) membershipSuccessView.style.display = 'block';
                membershipSecurity.resetTimer();
            } catch (err) {
                resetTurnstileSlot('membership');
                const msg = err && err.message ? err.message : 'Unable to submit application right now.';
                alert(msg + ' Please try again in a moment.');
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }
            }
        });
    }

    // =========================================
    // Back to Top Button
    // =========================================
    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 400) {
                backToTopBtn.classList.add('visible');
            } else {
                backToTopBtn.classList.remove('visible');
            }
        });
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }

    // =========================================
    // Animated Stat Counters
    // =========================================
    const statNumbers = document.querySelectorAll('.stat-number[data-target]');
    if (statNumbers.length > 0) {
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    const target = parseInt(el.getAttribute('data-target'), 10);
                    const duration = 2000;
                    const stepTime = Math.max(Math.floor(duration / target), 10);
                    let current = 0;
                    
                    const isPercentage = el.getAttribute('data-target') === '100'; // Specific to the 100%
                    
                    const timer = setInterval(() => {
                        current += Math.ceil(target / (duration / stepTime));
                        if (current >= target) {
                            current = target;
                            clearInterval(timer);
                        }
                        el.textContent = current + (isPercentage ? '%' : '');
                    }, stepTime);
                    obs.unobserve(el);
                }
            });
        }, { threshold: 0.5 });
        
        statNumbers.forEach(num => observer.observe(num));
    }
});
