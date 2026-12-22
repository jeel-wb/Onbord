/**
 * ONBOARDS — Dedicated About Us Scroll & Interactive 3D Card Engine
 * (public/js/about-scroll-animation.js)
 * Coordinates GSAP + ScrollTrigger 4-scene camera scrubbing + masked headline reveals
 * AND applies perspective 3D card tilt + image parallax ONLY to About section cards.
 */
(function (global) {
  'use strict';

  const doc = global.document;
  const gsap = global.gsap;
  const ScrollTrigger = global.ScrollTrigger;
  const reducedMotion = () => Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const isCoarsePointer = () => Boolean(global.matchMedia && global.matchMedia('(pointer: coarse)').matches);

  function initAboutCard3DTilt() {
    const section = doc.querySelector('.ob-about-cards-section');
    if (!section || reducedMotion() || isCoarsePointer()) return;

    section.querySelectorAll('.pcard').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const rx = (-ny * 7).toFixed(2);
        const ry = (nx * 8).toFixed(2);
        card.style.transform = `perspective(1000px) translateY(-6px) rotateX(${rx}deg) rotateY(${ry}deg)`;
        const img = card.querySelector('.ob-about-pcard__media img');
        if (img) {
          img.style.transform = `scale(1.08) translate3d(${(-nx * 10).toFixed(1)}px, ${(-ny * 8).toFixed(1)}px, 0)`;
        }
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
        const img = card.querySelector('.ob-about-pcard__media img');
        if (img) img.style.transform = '';
      });
    });
  }

  function initAboutScroll() {
    initAboutCard3DTilt();

    const shell = doc.getElementById('ob-about-3d-shell');
    if (!shell) return;

    const stages = Array.from(shell.querySelectorAll('.ob-about-stage'));
    const navBtns = Array.from(shell.querySelectorAll('[data-about-jump]'));

    function setActiveStage(idx) {
      stages.forEach((s, i) => s.classList.toggle('is-active', i === idx));
      navBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    }

    navBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const target = stages[idx];
        if (target) target.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
      });
    });

    if (!gsap || !ScrollTrigger || reducedMotion()) {
      setActiveStage(0);
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    ScrollTrigger.create({
      trigger: '#ob-about-3d-story',
      start: 'top 65%',
      end: 'bottom 45%',
      scrub: 0.65,
      onUpdate(self) {
        if (global.ONBOARDS_ABOUT_3D && typeof global.ONBOARDS_ABOUT_3D.setProgress === 'function') {
          global.ONBOARDS_ABOUT_3D.setProgress(self.progress);
        }
        const stageIdx = self.progress < 0.25 ? 0 : (self.progress < 0.55 ? 1 : (self.progress < 0.8 ? 2 : 3));
        setActiveStage(stageIdx);
      }
    });

    stages.forEach((stage, idx) => {
      const masks = stage.querySelectorAll('.ob-about-stage__mask > span');
      if (masks.length) {
        gsap.fromTo(
          masks,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.08,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: stage,
              start: idx === 0 ? 'top 90%' : 'top 76%',
              toggleActions: 'play none none reverse'
            }
          }
        );
      }
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', initAboutScroll, { once: true });
  } else {
    initAboutScroll();
  }
})(window);
