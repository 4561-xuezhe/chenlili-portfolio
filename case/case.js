/* ==========================================================================
   案例详情页 · 共用脚本
   内容：导航滚动态 / 移动端菜单 / 滚动进场 / 图片槽占位检测 / 合作咨询浮层
   全站联系信息只在这一处维护（下面的 CONTACT 常量）。
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- ↓↓↓ 联系方式：改这里，所有页面共用 ↓↓↓ ---------- */
  var CONTACT = {
    email: 'chen2008liaini@163.com',
    phone: '18811169644'
  };
  /* ---------- ↑↑↑ 联系方式 ↑↑↑ ---------- */

  var nav = document.getElementById('nav');
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('mobileMenu');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 导航滚动态 ---------- */
  if (nav) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        nav.classList.toggle('scrolled', (window.scrollY || window.pageYOffset) > 8);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 移动端菜单 ---------- */
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    var collapseMenu = function () {
      menu.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    };

    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', collapseMenu);
    });
  }

  /* ---------- 滚动进场 ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if (!reduced && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in-view'); });
  }

  /* ---------- 图片槽占位检测 ----------
     图集里的每个 .fig 默认带 is-empty（占位卡可见）。
     对应的图一旦真的加载出来，就去掉 is-empty 把占位卡换掉。
     这样：图还没放 → 显示标注了尺寸的占位卡；图放好了 → 什么都不用改，自动显示。 */
  var slots = document.querySelectorAll('.fig[data-label]');

  /* 图集计数：「共 4 张 · 点击放大」里的张数按实际已放入的图算，空的槽不算数。
     用函数声明（会提升），这样下面的 markEmpty / markFilled 随时能安全调用。 */
  function refreshGalleryMeta() {
    var meta = document.getElementById('galleryMeta');
    if (!meta) return;
    var filled = 0;
    slots.forEach(function (fig) { if (!fig.classList.contains('is-empty')) filled++; });
    meta.textContent = filled ? '共 ' + filled + ' 张 · 点击放大' : slots.length + ' 张待补图';
  }

  var markEmpty = function (fig) { fig.classList.add('is-empty'); refreshGalleryMeta(); };
  var markFilled = function (fig) { fig.classList.remove('is-empty'); refreshGalleryMeta(); };

  slots.forEach(function (fig) {
    var img = fig.querySelector('img');
    if (!img) { markEmpty(fig); return; }

    var filled = function () { markFilled(fig); };
    var empty = function () { markEmpty(fig); };

    img.addEventListener('load', filled);
    img.addEventListener('error', empty);

    // 脚本可能在图已经加载/失败之后才跑到（缓存命中或快速 404）
    if (img.complete) {
      if (img.naturalWidth > 0) filled();
      else empty();
    }
  });

  // 兜底：error 事件不冒泡，用捕获阶段接住后来才失败的图
  window.addEventListener('error', function (e) {
    var el = e.target;
    if (el && el.tagName === 'IMG') {
      var fig = el.closest && el.closest('.fig[data-label]');
      if (fig) markEmpty(fig);
    }
  }, true);

  refreshGalleryMeta();

  /* ---------- 灯箱 ----------
     只列已放入的图，点任意一张进入，← → 或左右按钮切换，Esc / 点背景关闭。 */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img');
    var lbCap = lb.querySelector('.lightbox-cap');
    var lbPrev = lb.querySelector('.lightbox-prev');
    var lbNext = lb.querySelector('.lightbox-next');
    var lbClose = lb.querySelector('.lightbox-close');
    var lbList = [];
    var lbIndex = 0;
    var lbLastFocused = null;

    var collect = function () {
      lbList = [];
      slots.forEach(function (fig) {
        if (fig.classList.contains('is-empty')) return;
        var img = fig.querySelector('img');
        if (img && img.naturalWidth > 0) {
          lbList.push({ src: img.currentSrc || img.src, alt: img.alt, label: fig.getAttribute('data-label') });
        }
      });
    };

    var render = function () {
      if (!lbList.length) { closeLb(); return; }
      lbIndex = ((lbIndex % lbList.length) + lbList.length) % lbList.length;
      var item = lbList[lbIndex];
      lbImg.src = item.src;
      lbImg.alt = item.alt;
      if (lbCap) lbCap.textContent = item.label + ' · ' + (lbIndex + 1) + ' / ' + lbList.length;
      var many = lbList.length > 1;
      if (lbPrev) lbPrev.hidden = !many;
      if (lbNext) lbNext.hidden = !many;
    };

    var openLb = function (fig) {
      collect();
      var target = fig.querySelector('img');
      var src = target ? (target.currentSrc || target.src) : '';
      lbIndex = 0;
      for (var i = 0; i < lbList.length; i++) {
        if (lbList[i].src === src) { lbIndex = i; break; }
      }
      if (!lbList.length) return;
      lbLastFocused = document.activeElement;
      lb.classList.add('open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      render();
      if (lbClose) lbClose.focus();
    };

    var closeLb = function () {
      lb.classList.remove('open');
      lb.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (lbLastFocused && lbLastFocused.focus) lbLastFocused.focus();
    };

    slots.forEach(function (fig) {
      fig.addEventListener('click', function () {
        if (fig.classList.contains('is-empty')) return; // 空槽不响应，避免打开空气
        openLb(fig);
      });
    });

    if (lbPrev) lbPrev.addEventListener('click', function (e) { e.stopPropagation(); lbIndex--; render(); });
    if (lbNext) lbNext.addEventListener('click', function (e) { e.stopPropagation(); lbIndex++; render(); });
    if (lbClose) lbClose.addEventListener('click', function (e) { e.stopPropagation(); closeLb(); });
    lb.addEventListener('click', function (e) {
      // 点图本身不关闭，点周围背景才关
      if (e.target === lb) closeLb();
    });

    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') { lbIndex--; render(); }
      else if (e.key === 'ArrowRight') { lbIndex++; render(); }
    });
  }

  /* ---------- 合作咨询浮层 ---------- */
  var modal = document.getElementById('contactModal');
  if (!modal) return;

  var emailLink = document.getElementById('contactEmail');
  var phoneLink = document.getElementById('contactPhone');
  var lastFocused = null;

  if (emailLink) {
    emailLink.textContent = CONTACT.email;
    emailLink.href = 'mailto:' + CONTACT.email;
  }
  if (phoneLink) {
    phoneLink.textContent = CONTACT.phone;
    phoneLink.href = 'tel:' + CONTACT.phone.replace(/[^+\d]/g, '');
  }

  var openModal = function () {
    lastFocused = document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  };

  var closeModal = function () {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  };

  document.querySelectorAll('[data-contact]').forEach(function (trigger) {
    trigger.addEventListener('click', function (e) {
      e.preventDefault();
      if (typeof collapseMenu === 'function') collapseMenu();
      openModal();
    });
  });

  modal.querySelectorAll('[data-close]').forEach(function (el) {
    el.addEventListener('click', closeModal);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  // 浮层内 Tab 焦点循环
  modal.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || !modal.classList.contains('open')) return;
    var focusables = modal.querySelectorAll('button, a[href]');
    if (!focusables.length) return;
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  // 一键复制
  modal.querySelectorAll('[data-copy]').forEach(function (btn) {
    var label = btn.textContent;
    var timer = null;

    var markDone = function () {
      btn.textContent = '已复制';
      btn.classList.add('done');
      clearTimeout(timer);
      timer = setTimeout(function () {
        btn.textContent = label;
        btn.classList.remove('done');
      }, 1600);
    };

    var legacyCopy = function (value) {
      var ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { if (document.execCommand('copy')) markDone(); } catch (err) { /* 不支持时忽略 */ }
      document.body.removeChild(ta);
    };

    btn.addEventListener('click', function () {
      var value = CONTACT[btn.getAttribute('data-copy')] || '';
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(value).then(markDone, function () { legacyCopy(value); });
      } else {
        legacyCopy(value);
      }
    });
  });
})();
