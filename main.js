/* =========================================================
   Studio MCI · 交互与滚动动效
   ========================================================= */
(function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 记录滚动条宽度，供标题左对齐抵消 .wrap 居中留白 ----------
     100vw 含滚动条、.wrap 居中按文档可用宽度，不扣除会出现半个滚动条的偏移 */
  function syncScrollbarWidth() {
    document.documentElement.style.setProperty('--sbw', (window.innerWidth - document.documentElement.clientWidth) + 'px');
  }
  syncScrollbarWidth();
  window.addEventListener('resize', syncScrollbarWidth, { passive: true });

  /* ---------- 窄屏表格改为纵向条目，避免横向滚动条 ---------- */
  document.querySelectorAll('table').forEach(table => {
    const heads = Array.from(table.querySelectorAll('thead th'));
    if (heads.length < 3) return;
    if (!table.dataset.stack) table.dataset.stack = '1';
    table.querySelectorAll('tbody tr').forEach(tr => {
      Array.from(tr.children).forEach((td, i) => {
        if (heads[i]) td.dataset.label = heads[i].textContent.trim();
      });
    });
  });

  /* ---------- 顶部导航明暗自适应（橙 / 米 / 黑三态） ---------- */
  /* 以 banner 下沿（约 64px）为判定线：下一屏顶部越过该线即切换，
     避免封面橙色只剩一条时 banner 仍停留在橙色。 */
  const topbar = $('#topbar');
  const topBlocks = $$('.scene, .stack-stage, .story-stage, footer');
  function updateTopbar() {
    if (!topbar) return;
    let scene = topBlocks[0];
    for (const b of topBlocks) {
      if (b.getBoundingClientRect().top <= 64) scene = b;
    }
    if (!scene) return;
    const isDark = scene.classList.contains('scene-dark') || scene.classList.contains('is-dark');
    const isLight = scene.classList.contains('scene-cream') || scene.classList.contains('scene-paper');
    topbar.classList.toggle('on-dark', isDark);
    topbar.classList.toggle('on-light', isLight && !isDark);
  }
  window.addEventListener('scroll', updateTopbar, { passive: true });
  window.addEventListener('resize', updateTopbar, { passive: true });
  updateTopbar();

  /* ---------- 系统入口：由 HTML 的 target="_blank" 直接打开在线原型 ---------- */

  /* ---------- P1 封面：悬停 3s 后带透视滑入并播放视频 ---------- */
  const hoverStage = $('#hoverStage');
  const cover = $('#cover');
  const coverVideo = $('#coverVideo');
  const coverMedia = $('#coverMedia');
  if (hoverStage && cover) {
    let coverTimer = null;
    function activateCover() {
      cover.classList.add('is-active');
      if (coverVideo && !coverMedia.classList.contains('no-video')) {
        const p = coverVideo.play();
        if (p && p.catch) p.catch(() => {});
      }
    }
    hoverStage.addEventListener('mouseenter', () => {
      clearTimeout(coverTimer);
      coverTimer = setTimeout(activateCover, 1000);
    });
    hoverStage.addEventListener('mouseleave', () => {
      clearTimeout(coverTimer);
      cover.classList.remove('is-active');
      if (coverVideo) coverVideo.pause();
    });
  }
  if (coverVideo) {
    coverVideo.addEventListener('error', () => coverMedia.classList.add('no-video'));
  }

  /* ---------- P3–P5 汇聚舞台 ---------- */
  const story = $('#story-stage');
  if (story && !reduced && window.innerWidth > 900) {
    const inUnits = $$('.orb-unit:not(.out-unit)');
    const outUnits = $$('.out-unit');
    const coreMain = $('#coreMain');
    const corePre = $('#corePre');
    const cpDesign = $('#cpDesign');
    const cpBody = $('#cpBody');
    const cpDaily = $('#cpDaily');
    const keywords = $$('.story-core-wrap .kw');
    const heads = $$('.story-head');
    const fly = { tl: [-320, -190], tr: [320, -190], bl: [-320, 190], br: [320, 190] };
    let ticking = false;

    function renderStory() {
      ticking = false;
      const rect = story.getBoundingClientRect();
      const travel = story.offsetHeight - window.innerHeight;
      const p = clamp(-rect.top / Math.max(1, travel), 0, 1);
      const inner = story.querySelector('.story-inner');
      const innerH = inner.offsetHeight, innerW = inner.offsetWidth;

      story.classList.toggle('is-dark', p > .34);
      updateTopbar();

      // 三个状态各占一页：小数字与主标题随滚动切换
      const hVis = [
        1 - ease(clamp((p - .28) / .10, 0, 1)),
        ease(clamp((p - .30) / .10, 0, 1)) * (1 - ease(clamp((p - .64) / .10, 0, 1))),
        ease(clamp((p - .66) / .10, 0, 1))
      ];
      heads.forEach((el, i) => {
        el.style.opacity = String(hVis[i]);
        el.style.transform = `translateY(${lerp(10, 0, hVis[i])}px)`;
        el.style.pointerEvents = hVis[i] > .5 ? 'auto' : 'none';
      });

      // 阶段一：四圆连同箭头作为整体一起飞出消失
      const outT = ease(clamp((p - .16) / .24, 0, 1));
      inUnits.forEach(el => {
        const d = fly[el.dataset.corner] || [0, 0];
        el.style.transform = `translate(${d[0] * outT}px, ${d[1] * outT}px) scale(${1 + .12 * outT})`;
        el.style.opacity = String(1 - outT);
        el.style.pointerEvents = outT > .7 ? 'none' : 'auto';
      });
      // 核心句「以动作序列作为记忆材料」始终锚在中心：三态重合、只做轻微呼吸缩放
      const coreScale = 1 + .2 * ease(clamp((p - .28) / .20, 0, 1)) - .2 * ease(clamp((p - .66) / .18, 0, 1));
      if (coreMain) coreMain.style.transform = `translate(-50%,-50%) scale(${coreScale})`;

      // 阶段一的设计落点副行淡出
      const designOut = ease(clamp((p - .15) / .15, 0, 1));
      if (cpDesign) cpDesign.style.opacity = String(1 - designOut);

      // 阶段二：围绕核心句长出「问题」前缀与「意义」后缀，组成完整一句话
      const full = ease(clamp((p - .32) / .16, 0, 1)) * (1 - ease(clamp((p - .65) / .11, 0, 1)));
      if (corePre) {
        corePre.style.opacity = String(full);
        corePre.style.transform = `translateX(-50%) translateY(${lerp(12, 0, full)}px)`;
      }
      if (cpBody) {
        cpBody.style.opacity = String(full);
        cpBody.style.transform = `translateX(-50%) translateY(${lerp(-12, 0, full)}px)`;
      }
      keywords.forEach((el, i) => {
        el.classList.toggle('is-em', p >= .42 + i * .07);
      });

      // 阶段三：四圆与反向箭头散开，核心句收拢并长出「让训练回到日常」
      const sp = ease(clamp((p - .70) / .22, 0, 1));
      outUnits.forEach(el => {
        const dx = innerW / 2 - (el.offsetLeft + el.offsetWidth / 2);
        const dy = innerH / 2 - (el.offsetTop + el.offsetHeight / 2);
        el.style.transform = `translate(${dx * (1 - sp)}px, ${dy * (1 - sp)}px) scale(${lerp(.68, 1, sp)})`;
        el.style.opacity = String(sp);
        el.style.pointerEvents = sp > .7 ? 'auto' : 'none';
      });
      if (cpDaily) {
        cpDaily.style.opacity = String(sp);
        cpDaily.style.transform = `translateX(-50%) translateY(${lerp(12, 0, sp)}px)`;
      }
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(renderStory); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', renderStory);
    renderStory();
  }

  /* ---------- 滚动叠图（20–23 / full-001–003 / 30–33） ---------- */
  const STACK_TEXT = {
    framework: [
      '<b>01 模块主框架</b>　动作库 → 动作选择与序列生成 → 动作编码 → 短期 / 长期记忆训练 → 长期记忆追踪评估 → 数据沉淀。',
      '<b>02 功能模块</b>　语音引导、动作示范、动作识别、记忆判定、记忆评估量表与后端数据库逐项落位。',
      '<b>03 规则层</b>　动作分类与准入规则、话术规则、序列生成规则、间隔提取规则与记忆评估公式贯穿全程。',
      '<b>04 完成度标注</b>　实心勾＝Studio 阶段已完成；半透明勾＝毕设阶段继续优化完善。'
    ],
    'framework-full': [
      '<b>01 模块主框架</b>　系统流程与数据大屏两条主线：编码 → 同场 / 跨天间隔提取 → 数据沉淀与能力评估。',
      '<b>02 功能与规则落位</b>　深绿＝功能（语音引导、动作示范、动作识别、后端数据库）；浅绿＝规则（话术、序列生成、间隔提取、分级提示、参数计算、量表与开放对话）。',
      '<b>03 完成度标注</b>　实心勾＝Studio 阶段已完成；浅色勾＝毕设阶段继续优化完善。'
    ],
    'memory-training': [
      '<b>01 动作编码</b>　动作库 → 动作序列（记忆材料）→ 主题词命名＋看示范 → 用户跟做。',
      '<b>02 间隔提取</b>　依文献排期：当天 30 s / 2 min / 5 min；跨天 1 周 / 2 周 / 1 月档。',
      '<b>03 记忆评分</b>　结果参数（想起、顺序系数）得记忆准确度；叠加过程参数得记忆能力。'
    ],
    'hint-flow': [
      '<b>01 动作提示一</b>　L0 自己做，超时前未做出 → 给 L1 场景线索（不报动作名）。',
      '<b>02 动作提示二</b>　提示一后仍未做出 → 当前动作 3D 慢示范＋动作说明（L2，全组仅一次）；额度用尽则 L4 重学。',
      '<b>03 继续或重学</b>　提示二后做出则继续下一动作；仍未做出则 L4 退出记忆轮重学，整组做完即结束。'
    ]
  };
  /* 每一步要显示的图层索引：框架页逐层叠加；流程页 30 延迟淡出、31 先淡入实现无闪烁替换 */
  const STACK_STEPS = {
    framework: [[0], [0, 1], [0, 1, 2], [0, 1, 2, 3]],
    'hint-flow': [[0], [0, 1], [0, 1, 2]],
    'memory-training': [[0], [0, 1], [0, 1, 2]],
    'framework-full': [[0], [0, 1], [0, 1, 2]],
    flow: [[0], [1], [1, 2], [1, 2, 3]],
    'flow-tech': [[0], [1]]
  };
  $$('.stack-stage').forEach(stage => {
    const key = stage.dataset.stack;
    const imgs = Array.from(stage.querySelectorAll('.stack-canvas img'));
    const caption = stage.querySelector('.stack-caption');
    const dots = Array.from(stage.querySelectorAll('.stack-dots i'));
    const texts = STACK_TEXT[key] || [];
    const flTitle = key === 'flow' ? $('#flTitle') : null;
    const steps = STACK_STEPS[key] || imgs.map((_, i) => imgs.slice(0, i + 1).map((__, j) => j));
    let ticking = false;

    function render() {
      ticking = false;
      const rect = stage.getBoundingClientRect();
      const travel = stage.offsetHeight - window.innerHeight;
      const p = travel <= 0 ? 0 : clamp(-rect.top / travel, 0, 1);
      const idx = clamp(Math.floor(p * steps.length), 0, steps.length - 1);
      const on = steps[idx];
      imgs.forEach((im, i) => im.classList.toggle('on', on.includes(i)));
      if (key === 'flow-tech') imgs.forEach((im, i) => { im.style.transitionDelay = on.includes(i) ? '.32s' : '0s'; });
      if (key === 'flow' && imgs[0]) imgs[0].classList.toggle('delayed-out', idx === 1);
      if (key === 'flow' && imgs[1]) imgs[1].classList.toggle('delayed-out', idx === 0);
      const lit = Math.min(idx, dots.length - 1);
      dots.forEach((d, i) => d.classList.toggle('on', i <= lit));
      if (caption && texts[idx]) caption.innerHTML = texts[idx];
      if (flTitle) {
        const next = idx >= 2 ? flTitle.dataset.detail : flTitle.dataset.base;
        if (flTitle.textContent !== next) {
          flTitle.textContent = next;
          flTitle.classList.remove('is-switching');
          void flTitle.offsetWidth;
          flTitle.classList.add('is-switching');
        }
      }
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(render); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', render);
    render();
  });

  /* ---------- P8 使用演示：仅在真正加载失败时显示占位提示 ---------- */
  const mainVideo = $('#mainDemoVideo');
  const demoEmpty = $('#demoEmpty');
  if (mainVideo) {
    const markReady = () => {
      if (demoEmpty) demoEmpty.style.display = 'none';
      mainVideo.style.display = 'block';
    };
    const markMissing = () => {
      if (demoEmpty) demoEmpty.style.display = 'grid';
      mainVideo.style.display = 'none';
    };
    mainVideo.addEventListener('loadedmetadata', markReady);
    mainVideo.addEventListener('canplay', markReady);
    mainVideo.addEventListener('error', markMissing);
    const src = mainVideo.querySelector('source');
    if (src) src.addEventListener('error', markMissing);
    if (mainVideo.readyState >= 1) markReady();
  }

  /* ---------- 系统框架大图：原地放大模式（滚轮缩放 / 拖动平移 / 图区域内裁切） ---------- */
  const ffCanvas = $('#ffCanvas');
  const ffInner = $('#ffCanvasInner');
  const ffZoomBtn = $('#ffZoomBtn');
  if (ffCanvas && ffInner && ffZoomBtn) {
    let fScale = 1, fPx = 0, fPy = 0, fDrag = null, fZoom = false;

    function applyFf() {
      ffCanvas.style.setProperty('--s', fScale);
      ffCanvas.style.setProperty('--px', fPx + 'px');
      ffCanvas.style.setProperty('--py', fPy + 'px');
    }
    function zoomFf(next, cx, cy) {
      const s = clamp(next, 1, 4);
      const k = s / fScale;
      const rect = ffInner.getBoundingClientRect();
      const ox = cx === undefined ? 0 : cx - (rect.left + rect.width / 2);
      const oy = cy === undefined ? 0 : cy - (rect.top + rect.height / 2);
      fPx = ox - k * (ox - fPx);
      fPy = oy - k * (oy - fPy);
      fScale = s;
      if (fScale === 1 && Math.abs(fPx) < 1 && Math.abs(fPy) < 1) { fPx = 0; fPy = 0; }
      applyFf();
      clampFfPan();
    }
    function clampFfPan() {
      const cr = ffCanvas.getBoundingClientRect();
      const w = ffInner.offsetWidth, h = ffInner.offsetHeight;
      const maxX = Math.max(0, (fScale * w - cr.width) / 2);
      const minY = Math.min(0, (1 - fScale) * h / 2);
      const maxY = Math.max(0, (fScale - 1) * h / 2 - 18);
      fPx = clamp(fPx, -maxX, maxX);
      fPy = clamp(fPy, minY, maxY);
      applyFf();
    }
    function enterFf() {
      fZoom = true;
      ffCanvas.classList.add('zoom-mode');
      ffZoomBtn.classList.add('is-on');
      ffZoomBtn.setAttribute('aria-pressed', 'true');
      ffZoomBtn.title = '退出放大，恢复原位';
      ffZoomBtn.setAttribute('aria-label', '退出放大，恢复原位');
      fScale = 1; fPx = 0; fPy = 0; applyFf();
    }
    function exitFf() {
      if (!fZoom) return;
      fZoom = false; fDrag = null;
      ffCanvas.classList.remove('zoom-mode', 'is-dragging');
      ffZoomBtn.classList.remove('is-on');
      ffZoomBtn.setAttribute('aria-pressed', 'false');
      ffZoomBtn.title = '放大查看细节';
      ffZoomBtn.setAttribute('aria-label', '放大查看细节');
      fScale = 1; fPx = 0; fPy = 0; applyFf();
      window.dispatchEvent(new Event('scroll'));
    }
    ffZoomBtn.addEventListener('click', () => fZoom ? exitFf() : enterFf());
    ffCanvas.addEventListener('click', e => {
      if (!fZoom && e.target.closest('img')) { e.stopPropagation(); enterFf(); }
    }, true);
    ffCanvas.addEventListener('wheel', e => {
      if (!fZoom) return;
      e.preventDefault(); e.stopPropagation();
      zoomFf(fScale * (e.deltaY < 0 ? 1.2 : 1 / 1.2), e.clientX, e.clientY);
    }, { passive: false });
    ffCanvas.addEventListener('dragstart', e => e.preventDefault());
    ffCanvas.addEventListener('pointerdown', e => {
      if (!fZoom || e.button !== 0) return;
      e.preventDefault();
      fDrag = { x: e.clientX, y: e.clientY, px: fPx, py: fPy };
      ffCanvas.classList.add('is-dragging');
      try { ffCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    window.addEventListener('pointermove', e => {
      if (!fDrag) return;
      e.preventDefault();
      fPx = fDrag.px + (e.clientX - fDrag.x);
      fPy = fDrag.py + (e.clientY - fDrag.y);
      clampFfPan();
    }, { passive: false });
    const endFfDrag = () => { fDrag = null; ffCanvas.classList.remove('is-dragging'); };
    window.addEventListener('pointerup', endFfDrag);
    window.addEventListener('pointercancel', endFfDrag);
    ffCanvas.addEventListener('dblclick', e => {
      if (!fZoom) return;
      e.preventDefault();
      zoomFf(fScale > 1.5 ? 1 : 2.2, e.clientX, e.clientY);
    });
    document.addEventListener('keydown', e => { if (fZoom && e.key === 'Escape') exitFf(); });
    window.addEventListener('scroll', () => { if (fZoom) exitFf(); }, { passive: true });
    window.addEventListener('resize', () => { if (fZoom) clampFfPan(); });
  }

  /* ---------- 图片点击放大 ---------- */
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  if (lightbox && lightboxImg) {
    document.addEventListener('click', e => {
      const img = e.target.closest('figure img, .figure img, .stack-canvas img');
      if (!img) return;
      if (img.closest('#framework-full')) return;
      /* 透明底图（公式式、流程图等）在深色放大层上无法辨认，不进 lightbox */
      if (img.hasAttribute('data-no-zoom') || img.closest('[data-no-zoom]')) return;
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt || '';
      lightbox.classList.add('open');
    });
    $('#lightboxClose').addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightboxImg.src = '';
  }

  /* ---------- 高保真横向卡片叠左右切换 ---------- */
  $$('[data-deck]').forEach(deck => {
    const track = deck.querySelector('.deck-scroll');
    if (!track) return;
    const step = () => {
      const card = track.querySelector('figure');
      return card ? card.getBoundingClientRect().width + 14 : 300;
    };
    const prev = deck.querySelector('.deck-btn.prev');
    const next = deck.querySelector('.deck-btn.next');
    if (prev) prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    if (next) next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  });

  /* ---------- 页尾参考文献条数与文献页自动同步 ---------- */
  const refCountEl = $('.end-card[href="progress/references.html"] .ec-k');
  if (refCountEl) {
    fetch('progress/references.html')
      .then(r => r.ok ? r.text() : '')
      .then(html => {
        const n = (html.match(/id="ref-\d+"/g) || []).length;
        if (n) refCountEl.textContent = 'REFERENCES · ' + n;
      })
      .catch(() => {});
  }

  /* ---------- 详情页目录高亮 ---------- */
  const toc = $('.doc-toc');
  if (toc) {
    const links = Array.from(toc.querySelectorAll('a'));
    const targets = links.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    window.addEventListener('scroll', () => {
      let cur = targets[0];
      for (const t of targets) {
        if (t.getBoundingClientRect().top <= 120) cur = t;
      }
      links.forEach(a => a.classList.toggle('on', cur && a.getAttribute('href') === '#' + cur.id));
    }, { passive: true });
  }

  /* ---------- 全局视频播放管理：同时只播一个 / 离屏与离页自动暂停 ---------- */
  const allVideos = $$('video');
  if (allVideos.length) {
    // 同一页同时只允许一个视频在播（节点页多个视频、主页演示两屏）
    allVideos.forEach(v => v.addEventListener('play', () => {
      allVideos.forEach(other => {
        if (other !== v && !other.paused) other.pause();
      });
    }));
    // 滚动离开视频所在屏（可见高度不足一半）时暂停，避免滚走后仍有声音
    const pauseOffscreen = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      allVideos.forEach(v => {
        if (v.paused || v.ended) return;
        const r = v.getBoundingClientRect();
        const visible = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        if (visible < Math.min(r.height, vh) * 0.5) v.pause();
      });
    };
    window.addEventListener('scroll', pauseOffscreen, { passive: true });
    window.addEventListener('resize', pauseOffscreen, { passive: true });
    // 隐藏标签页或离开当前节点页 / 回到主页时全部暂停
    const pauseAll = () => allVideos.forEach(v => { if (!v.paused) v.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAll(); });
    window.addEventListener('pagehide', pauseAll);
    window.addEventListener('beforeunload', pauseAll);
  }
})();
