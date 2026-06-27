class TargetCursor {
  constructor(options = {}) {
    this.targetSelector = options.targetSelector || '.cursor-target';
    this.spinDuration = options.spinDuration !== undefined ? options.spinDuration : 2;
    this.hideDefaultCursor = options.hideDefaultCursor !== undefined ? options.hideDefaultCursor : true;
    this.hoverDuration = options.hoverDuration !== undefined ? options.hoverDuration : 0.2;
    this.parallaxOn = options.parallaxOn !== undefined ? options.parallaxOn : true;
    this.cursorColor = options.cursorColor || '#ffffff';
    this.cursorColorOnTarget = options.cursorColorOnTarget;

    this.cursorEl = null;
    this.dotEl = null;
    this.corners = [];
    this.spinTl = null;
    this.containingBlock = null;

    this.isActive = false;
    this.targetCornerPositions = null;
    this.activeStrength = { current: 0 };
    this.activeTarget = null;
    this.currentLeaveHandler = null;
    this.resumeTimeout = null;

    this.borderWidth = 3;
    this.cornerSize = 12;

    this.isMobile = this.checkMobile();

    // Bind this to methods to ensure correct context inside event listeners
    this.moveHandler = this.moveCursor.bind(this);
    this.scrollHandler = this.handleScroll.bind(this);
    this.mouseDownHandler = this.handleMouseDown.bind(this);
    this.mouseUpHandler = this.handleMouseUp.bind(this);
    this.enterHandler = this.handleMouseEnter.bind(this);
    this.resizeHandler = this.handleResize.bind(this);
    this.tickerFn = this.updateTicker.bind(this);

    if (!this.isMobile) {
      this.init();
    }
  }

  checkMobile() {
    if (typeof window === 'undefined') return false;
    const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isSmallScreen = window.innerWidth <= 768;
    const userAgent = navigator.userAgent || navigator.vendor || window.opera;
    const mobileRegex = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i;
    const isMobileUserAgent = mobileRegex.test(userAgent.toLowerCase());
    return (hasTouchScreen && isSmallScreen) || isMobileUserAgent;
  }

  getContainingBlock(element) {
    let node = element?.parentElement;
    while (node && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if (
        style.transform !== 'none' ||
        style.perspective !== 'none' ||
        style.filter !== 'none' ||
        style.willChange.includes('transform') ||
        style.willChange.includes('perspective') ||
        style.willChange.includes('filter') ||
        /paint|layout|strict|content/.test(style.contain)
      ) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  getContainingBlockOffset(block) {
    if (!block) return { x: 0, y: 0 };
    const rect = block.getBoundingClientRect();
    return { x: rect.left + block.clientLeft, y: rect.top + block.clientTop };
  }

  init() {
    // 1. Create the Cursor Elements
    this.cursorEl = document.createElement('div');
    this.cursorEl.className = 'target-cursor-wrapper';
    
    this.dotEl = document.createElement('div');
    this.dotEl.className = 'target-cursor-dot';
    this.dotEl.style.backgroundColor = this.cursorColor;
    this.cursorEl.appendChild(this.dotEl);

    const cornerClasses = ['corner-tl', 'corner-tr', 'corner-br', 'corner-bl'];
    cornerClasses.forEach(cls => {
      const corner = document.createElement('div');
      corner.className = `target-cursor-corner ${cls}`;
      corner.style.borderColor = this.cursorColor;
      this.cursorEl.appendChild(corner);
      this.corners.push(corner);
    });

    document.body.appendChild(this.cursorEl);

    // 2. Hide Default Cursor if configured
    this.originalCursor = document.body.style.cursor;
    if (this.hideDefaultCursor) {
      document.body.style.cursor = 'none';
    }

    // 3. Measure Containing Block for coordinate mapping
    this.containingBlock = this.getContainingBlock(this.cursorEl);
    const initialOffset = this.getContainingBlockOffset(this.containingBlock);

    // 4. Center cursor initially
    gsap.set(this.cursorEl, {
      xPercent: -50,
      yPercent: -50,
      x: window.innerWidth / 2 - initialOffset.x,
      y: window.innerHeight / 2 - initialOffset.y
    });

    // 5. Create spinning animation timeline
    this.createSpinTimeline();

    // 6. Bind Event Listeners
    this.bindEvents();
  }

  createSpinTimeline() {
    if (this.spinTl) {
      this.spinTl.kill();
    }
    this.spinTl = gsap.timeline({ repeat: -1 })
      .to(this.cursorEl, { rotation: '+=360', duration: this.spinDuration, ease: 'none' });
  }

  bindEvents() {
    window.addEventListener('mousemove', this.moveHandler);
    window.addEventListener('scroll', this.scrollHandler, { passive: true });
    window.addEventListener('mousedown', this.mouseDownHandler);
    window.addEventListener('mouseup', this.mouseUpHandler);
    window.addEventListener('mouseover', this.enterHandler, { passive: true });
    window.addEventListener('resize', this.resizeHandler);
  }

  moveCursor(e) {
    if (!this.cursorEl) return;
    let x, y;
    if (e && typeof e === 'object' && 'clientX' in e) {
      x = e.clientX;
      y = e.clientY;
    } else {
      x = arguments[0];
      y = arguments[1];
    }
    const { x: offsetX, y: offsetY } = this.getContainingBlockOffset(this.containingBlock);
    gsap.to(this.cursorEl, {
      x: x - offsetX,
      y: y - offsetY,
      duration: 0.1,
      ease: 'power3.out'
    });
  }

  handleScroll() {
    if (!this.activeTarget || !this.cursorEl) return;
    const { x: offsetX, y: offsetY } = this.getContainingBlockOffset(this.containingBlock);
    const mouseX = gsap.getProperty(this.cursorEl, 'x') + offsetX;
    const mouseY = gsap.getProperty(this.cursorEl, 'y') + offsetY;
    const elementUnderMouse = document.elementFromPoint(mouseX, mouseY);
    const isStillOverTarget =
      elementUnderMouse &&
      (elementUnderMouse === this.activeTarget || elementUnderMouse.closest(this.targetSelector) === this.activeTarget);
    if (!isStillOverTarget) {
      if (this.currentLeaveHandler) {
        this.currentLeaveHandler();
      }
    }
  }

  handleMouseDown() {
    if (!this.dotEl) return;
    gsap.to(this.dotEl, { scale: 0.7, duration: 0.3 });
    gsap.to(this.cursorEl, { scale: 0.9, duration: 0.2 });
  }

  handleMouseUp() {
    if (!this.dotEl) return;
    gsap.to(this.dotEl, { scale: 1, duration: 0.3 });
    gsap.to(this.cursorEl, { scale: 1, duration: 0.2 });
  }

  handleMouseEnter(e) {
    const directTarget = e.target;
    const allTargets = [];
    let current = directTarget;
    while (current && current !== document.body) {
      if (current.nodeType === 1 && current.matches(this.targetSelector)) {
        allTargets.push(current);
      }
      current = current.parentElement;
    }
    const target = allTargets[0] || null;
    if (!target || !this.cursorEl || !this.corners.length) return;
    if (this.activeTarget === target) return;
    if (this.activeTarget) {
      this.cleanupTarget(this.activeTarget);
    }
    if (this.resumeTimeout) {
      clearTimeout(this.resumeTimeout);
      this.resumeTimeout = null;
    }

    this.activeTarget = target;
    this.corners.forEach(corner => gsap.killTweensOf(corner, 'x,y'));

    gsap.killTweensOf(this.cursorEl, 'rotation');
    this.spinTl?.pause();
    gsap.set(this.cursorEl, { rotation: 0 });

    if (this.cursorColorOnTarget) {
      gsap.to(this.corners, {
        borderColor: this.cursorColorOnTarget,
        duration: 0.15,
        ease: 'power2.out'
      });
      if (this.dotEl) {
        gsap.to(this.dotEl, {
          backgroundColor: this.cursorColorOnTarget,
          duration: 0.15,
          ease: 'power2.out'
        });
      }
    }

    const rect = target.getBoundingClientRect();
    const { x: offsetX, y: offsetY } = this.getContainingBlockOffset(this.containingBlock);
    const cursorX = gsap.getProperty(this.cursorEl, 'x');
    const cursorY = gsap.getProperty(this.cursorEl, 'y');

    this.targetCornerPositions = [
      { x: rect.left - this.borderWidth - offsetX, y: rect.top - this.borderWidth - offsetY },
      { x: rect.right + this.borderWidth - this.cornerSize - offsetX, y: rect.top - this.borderWidth - offsetY },
      { x: rect.right + this.borderWidth - this.cornerSize - offsetX, y: rect.bottom + this.borderWidth - this.cornerSize - offsetY },
      { x: rect.left - this.borderWidth - offsetX, y: rect.bottom + this.borderWidth - this.cornerSize - offsetY }
    ];

    this.isActive = true;
    gsap.ticker.add(this.tickerFn);

    gsap.to(this.activeStrength, {
      current: 1,
      duration: this.hoverDuration,
      ease: 'power2.out'
    });

    this.corners.forEach((corner, i) => {
      gsap.to(corner, {
        x: this.targetCornerPositions[i].x - cursorX,
        y: this.targetCornerPositions[i].y - cursorY,
        duration: 0.2,
        ease: 'power2.out'
      });
    });

    const leaveHandler = () => {
      gsap.ticker.remove(this.tickerFn);

      this.isActive = false;
      this.targetCornerPositions = null;
      gsap.set(this.activeStrength, { current: 0, overwrite: true });
      this.activeTarget = null;

      if (this.cursorColorOnTarget) {
        gsap.to(this.corners, {
          borderColor: this.cursorColor,
          duration: 0.15,
          ease: 'power2.out'
        });
        if (this.dotEl) {
          gsap.to(this.dotEl, {
            backgroundColor: this.cursorColor,
            duration: 0.15,
            ease: 'power2.out'
          });
        }
      }

      gsap.killTweensOf(this.corners, 'x,y');
      const positions = [
        { x: -this.cornerSize * 1.5, y: -this.cornerSize * 1.5 },
        { x: this.cornerSize * 0.5, y: -this.cornerSize * 1.5 },
        { x: this.cornerSize * 0.5, y: this.cornerSize * 0.5 },
        { x: -this.cornerSize * 1.5, y: this.cornerSize * 0.5 }
      ];
      const tl = gsap.timeline();
      this.corners.forEach((corner, index) => {
        tl.to(
          corner,
          {
            x: positions[index].x,
            y: positions[index].y,
            duration: 0.3,
            ease: 'power3.out'
          },
          0
        );
      });

      this.resumeTimeout = setTimeout(() => {
        if (!this.activeTarget && this.cursorEl && this.spinTl) {
          const currentRotation = gsap.getProperty(this.cursorEl, 'rotation');
          const normalizedRotation = currentRotation % 360;
          this.spinTl.kill();
          this.spinTl = gsap.timeline({ repeat: -1 })
            .to(this.cursorEl, { rotation: '+=360', duration: this.spinDuration, ease: 'none' });
          gsap.to(this.cursorEl, {
            rotation: normalizedRotation + 360,
            duration: this.spinDuration * (1 - normalizedRotation / 360),
            ease: 'none',
            onComplete: () => {
              this.spinTl?.restart();
            }
          });
        }
        this.resumeTimeout = null;
      }, 50);

      this.cleanupTarget(target);
    };

    this.currentLeaveHandler = leaveHandler;
    target.addEventListener('mouseleave', leaveHandler);
  }

  cleanupTarget(target) {
    if (this.currentLeaveHandler) {
      target.removeEventListener('mouseleave', this.currentLeaveHandler);
    }
    this.currentLeaveHandler = null;
  }

  handleResize() {
    if (this.cursorEl) {
      this.containingBlock = this.getContainingBlock(this.cursorEl);
    }
  }

  updateTicker() {
    if (!this.targetCornerPositions || !this.cursorEl || !this.corners.length) {
      return;
    }

    const strength = this.activeStrength.current;
    if (strength === 0) return;

    const cursorX = gsap.getProperty(this.cursorEl, 'x');
    const cursorY = gsap.getProperty(this.cursorEl, 'y');

    this.corners.forEach((corner, i) => {
      const currentX = gsap.getProperty(corner, 'x');
      const currentY = gsap.getProperty(corner, 'y');

      const targetX = this.targetCornerPositions[i].x - cursorX;
      const targetY = this.targetCornerPositions[i].y - cursorY;

      const finalX = currentX + (targetX - currentX) * strength;
      const finalY = currentY + (targetY - currentY) * strength;

      const duration = strength >= 0.99 ? (this.parallaxOn ? 0.2 : 0) : 0.05;

      gsap.to(corner, {
        x: finalX,
        y: finalY,
        duration: duration,
        ease: duration === 0 ? 'none' : 'power1.out',
        overwrite: 'auto'
      });
    });
  }

  destroy() {
    if (this.isMobile) return;
    
    if (this.tickerFn) {
      gsap.ticker.remove(this.tickerFn);
    }

    window.removeEventListener('mousemove', this.moveHandler);
    window.removeEventListener('scroll', this.scrollHandler);
    window.removeEventListener('mousedown', this.mouseDownHandler);
    window.removeEventListener('mouseup', this.mouseUpHandler);
    window.removeEventListener('mouseover', this.enterHandler);
    window.removeEventListener('resize', this.resizeHandler);

    if (this.activeTarget) {
      this.cleanupTarget(this.activeTarget);
    }

    this.spinTl?.kill();
    document.body.style.cursor = this.originalCursor;
    if (this.cursorEl) {
      this.cursorEl.remove();
    }
  }
}
window.TargetCursor = TargetCursor;
