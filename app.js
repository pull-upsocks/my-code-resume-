
/* ================= 全局证书与画廊图片错误降级处理函数 ================= */
window.handleCertImgError = function (imgEl) {
  var failedUrl = imgEl.src;
  console.error('加载失败的链接:', failedUrl);

  // 如果 .jpg 加载失败，自动兼容尝试切换为同名 .png
  if (!imgEl.dataset.triedPng && /\.jpg($|\?)/i.test(failedUrl)) {
    imgEl.dataset.triedPng = 'true';
    var pngUrl = failedUrl.replace(/\.jpg($|\?)/i, '.png$1');
    console.warn('正在尝试兼容切换为 PNG 格式:', pngUrl);
    imgEl.src = pngUrl;
    var card = imgEl.closest('.cert-card, .exp-gallery-col, .horizon-card');
    if (card) card.setAttribute('data-lb-src', pngUrl);
    return;
  }

  // 如果 CDN 节点偶发波动，自动回退尝试 GitHub Raw 官方直链
  if (!imgEl.dataset.triedRaw && failedUrl.indexOf('jsdelivr.net/gh/') !== -1) {
    imgEl.dataset.triedRaw = 'true';
    var rawUrl = failedUrl
      .replace(/https?:\/\/[^/]+\/gh\/([^/]+)\/([^@]+)@([^/]+)\//i, 'https://raw.githubusercontent.com/$1/$2/$3/')
      .replace(/\.png($|\?)/i, '.jpg$1');
    console.warn('正在尝试切换至 GitHub Raw 直链:', rawUrl);
    imgEl.src = rawUrl;
    var cardRaw = imgEl.closest('.cert-card, .exp-gallery-col, .horizon-card');
    if (cardRaw) cardRaw.setAttribute('data-lb-src', rawUrl);
    return;
  }

  // 显示醒目的红色方块占位
  var idx = imgEl.getAttribute('data-idx') || '?';
  var parent = imgEl.parentElement;
  if (parent) {
    parent.innerHTML =
      '<div class="cert-error-box">' +
        '<div>❌ 资源 ' + idx + ' 加载失败</div>' +
        '<div style="font-size:10.5px;font-weight:500;margin-top:4px;opacity:.85;">' + decodeURI(failedUrl) + '</div>' +
      '</div>';
  }
};

(function () {
  'use strict';

  /* ================= 建立基础工具库 (Icons 提前定义防止报错) ================= */
  var icons = {
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="m8.21 13.89-1.4 7.02L12 18.4l5.19 2.51-1.4-7.02"/></svg>'
  };

  // 安全 URL 编码：确保中文字符、空格、+ 和 & 能被正确编码，且不会产生二次编码问题
  function safeEncodeUrl(url) {
    if (!url) return '';
    try {
      return encodeURI(decodeURI(url)).replace(/\+/g, '%2B').replace(/&/g, '%26');
    } catch (e) {
      return encodeURI(url).replace(/\+/g, '%2B').replace(/&/g, '%26');
    }
  }

  /* =====================================================================
   * 顶部参数化控制常量
   * ===================================================================== */
  const DRAG_SENSITIVITY = 1.05;
  const INERTIA_WEIGHT   = 260;
  const MAX_SWIPE_SKIP   = 2;
  const CLICK_THRESHOLD  = 5;
  const SNAP_DURATION    = '0.68s';
  const SNAP_EASING      = 'cubic-bezier(0.25, 0.8, 0.25, 1)';

  const { CDN_HOST, galleryCardsData } = resumeContent;

  let activeIndex = 2;
  let virtualIndex = 2.0;
  let stepX = 260;

  const cardDomElements = [];
  const dotDomElements = [];

  let isDragging = false;
  let activePointerId = null;
  let startX = 0;
  let startY = 0;
  let dragStartVirtualIndex = 2.0;
  let maxMoveDistance = 0;
  let pressedCardIndex = -1;
  let velocitySamples = [];
  let rafPending = false;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function initCurvedGallery() {
    const viewportEl = document.getElementById("galleryViewport");
    const trackEl = document.getElementById("carouselTrack");
    const paginationEl = document.getElementById("carouselPagination");
    if (!viewportEl || !trackEl || !paginationEl) return;

    trackEl.innerHTML = "";
    paginationEl.innerHTML = "";
    cardDomElements.length = 0;
    dotDomElements.length = 0;

    galleryCardsData.forEach((item, index) => {
      const card = document.createElement("article");
      card.className = "carousel-card";
      card.dataset.index = index;
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-label", item.title);
      card._prevOffset = 0;

      const surface = document.createElement("div");
      surface.className = "card-surface";

      const hasCover = item.coverImage && item.coverImage.trim() !== "";
      // 优化 2：3D 弧形画廊按需渐进加载（优先加载当前正中心及左右相邻的 3 张图，其余延后 800ms）
      if (hasCover) {
        let safeUrl = safeEncodeUrl(item.coverImage);
        surface.style.backgroundSize = "cover";
        surface.style.backgroundPosition = "center";
        const isPriority = Math.abs(index - activeIndex) <= 1;
        if (isPriority) {
          surface.style.backgroundImage = `url("${safeUrl}")`;
        } else {
          setTimeout(() => {
            surface.style.backgroundImage = `url("${safeUrl}")`;
          }, 800);
        }
      }

      surface.innerHTML = `
        <div class="card-content-3d">
          ${!hasCover ? '<span class="card-placeholder-badge">封面待补充 · Tech & Horizons</span>' : ''}
          <h2 class="card-main-title">${item.title}</h2>
          <span class="card-link-hint">点击进入细分内容 ↗</span>
        </div>
      `;

      card.appendChild(surface);

      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleCardAction(index);
        }
      });

      trackEl.appendChild(card);
      cardDomElements.push(card);

      const dot = document.createElement("button");
      dot.className = "page-dot";
      dot.type = "button";
      dot.setAttribute("aria-label", `切换到第 ${index + 1} 张卡片`);
      dot.addEventListener("click", () => {
        snapToIndex(index);
      });
      paginationEl.appendChild(dot);
      dotDomElements.push(dot);
    });

    recalcLayoutMetrics();
    updateCarousel(virtualIndex, false);

    viewportEl.addEventListener("pointerdown", onPointerDown);
    viewportEl.addEventListener("pointermove", onPointerMove);
    viewportEl.addEventListener("pointerup", onPointerUpOrCancel);
    viewportEl.addEventListener("pointercancel", onPointerUpOrCancel);
    viewportEl.addEventListener("dragstart", (e) => e.preventDefault());

    window.addEventListener("keydown", (e) => {
      if (document.body.classList.contains("cover-locked")) return;
      if (e.key === "ArrowLeft") {
        snapToIndex(activeIndex - 1);
      } else if (e.key === "ArrowRight") {
        snapToIndex(activeIndex + 1);
      }
    });

    let resizeRaf = null;
    window.addEventListener("resize", () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        recalcLayoutMetrics();
        updateCarousel(virtualIndex, false);
      });
    });
  }

  function recalcLayoutMetrics() {
    const trackEl = document.getElementById("carouselTrack");
    if (!trackEl) return;
    const vw = window.innerWidth;
    const cardW = Math.max(210, Math.min(320, vw * 0.235));
    const cardH = Math.round(cardW * (4 / 3));
    trackEl.style.setProperty("--card-w", `${cardW}px`);
    trackEl.style.setProperty("--card-h", `${cardH}px`);
    stepX = Math.max(150, Math.min(310, vw * 0.225));
  }

  function updateCarousel(centerVirtualIdx, withTransition) {
    const total = galleryCardsData.length;
    if (!total) return;

    const transitionValue = withTransition
      ? `transform ${SNAP_DURATION} ${SNAP_EASING}, opacity ${SNAP_DURATION} ${SNAP_EASING}`
      : "none";

    const nearestIndex = mod(Math.round(centerVirtualIdx), total);

    cardDomElements.forEach((card, index) => {
      let offset = (index - centerVirtualIdx) % total;
      if (offset > total / 2) offset -= total;
      if (offset < -total / 2) offset += total;

      const absOffset = Math.abs(offset);
      const sign = offset === 0 ? 0 : Math.sign(offset);
      const jumpedWrapBoundary = Math.abs(offset - (card._prevOffset || 0)) > total / 2;
      card._prevOffset = offset;

      let translateX = 0;
      let translateZ = 0;
      let rotateY = 0;
      let scale = 1;
      let opacity = 1;

      if (absOffset <= 1) {
        const t = absOffset;
        translateX = sign * lerp(0, stepX, t);
        translateZ = lerp(0, -85, t);
        rotateY    = -sign * lerp(0, 30, t);
        scale      = lerp(1.0, 0.88, t);
        opacity    = lerp(1.0, 0.84, t);
      } else if (absOffset <= 2) {
        const t = absOffset - 1;
        translateX = sign * lerp(stepX, stepX * 1.86, t);
        translateZ = lerp(-85, -200, t);
        rotateY    = -sign * lerp(30, 48, t);
        scale      = lerp(0.88, 0.76, t);
        opacity    = lerp(0.84, 0.46, t);
      } else {
        const t = Math.min(1, absOffset - 2);
        translateX = sign * lerp(stepX * 1.86, stepX * 2.45, t);
        translateZ = lerp(-200, -320, t);
        rotateY    = -sign * lerp(48, 60, t);
        scale      = lerp(0.76, 0.64, t);
        opacity    = lerp(0.46, 0.0, t);
      }

      const zIndex = Math.round(100 - absOffset * 20);

      if (!withTransition || jumpedWrapBoundary) {
        card.style.transition = "none";
      } else {
        card.style.transition = transitionValue;
      }

      card.style.transform = `translate3d(${translateX.toFixed(2)}px, 0px, ${translateZ.toFixed(2)}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = zIndex;
      card.classList.toggle("is-active", index === nearestIndex && absOffset < 0.45);
    });

    dotDomElements.forEach((dot, idx) => {
      dot.classList.toggle("active", idx === nearestIndex);
    });
  }

  function onPointerDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const viewportEl = document.getElementById("galleryViewport");
    isDragging = true;
    activePointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    dragStartVirtualIndex = virtualIndex;
    maxMoveDistance = 0;

    const hitCard = e.target.closest ? e.target.closest(".carousel-card") : null;
    pressedCardIndex = hitCard ? parseInt(hitCard.dataset.index, 10) : -1;

    const now = performance.now();
    velocitySamples = [{ x: e.clientX, time: now }];

    viewportEl.classList.add("is-dragging");
    try { viewportEl.setPointerCapture(e.pointerId); } catch (err) {}
    cardDomElements.forEach((c) => c.classList.add("no-transition"));
  }

  function onPointerMove(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const dist = Math.hypot(dx, dy);
    if (dist > maxMoveDistance) maxMoveDistance = dist;
    
    const now = performance.now();
    velocitySamples.push({ x: e.clientX, time: now });
    while (velocitySamples.length > 2 && now - velocitySamples[0].time > 110) {
      velocitySamples.shift();
    }

    const indexOffset = -(dx * DRAG_SENSITIVITY) / stepX;
    virtualIndex = dragStartVirtualIndex + indexOffset;

    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        if (isDragging) updateCarousel(virtualIndex, false);
      });
    }
  }

  function onPointerUpOrCancel(e) {
    if (!isDragging || e.pointerId !== activePointerId) return;
    const viewportEl = document.getElementById("galleryViewport");
    isDragging = false;
    activePointerId = null;
    viewportEl.classList.remove("is-dragging");
    cardDomElements.forEach((c) => c.classList.remove("no-transition"));

    try {
      if (viewportEl.hasPointerCapture(e.pointerId)) {
        viewportEl.releasePointerCapture(e.pointerId);
      }
    } catch (err) {}

    if (maxMoveDistance < CLICK_THRESHOLD) {
      if (pressedCardIndex !== -1) {
        handleCardAction(pressedCardIndex);
        return;
      }
      snapToIndex(Math.round(virtualIndex));
      return;
    }

    const now = performance.now();
    let velocityX = 0;
    if (velocitySamples.length >= 2) {
      const first = velocitySamples[0];
      const last = velocitySamples[velocitySamples.length - 1];
      const dt = last.time - first.time;
      if (dt > 5 && now - last.time < 80) {
        velocityX = (last.x - first.x) / dt;
      }
    }

    const inertiaIndexDelta = -(velocityX * INERTIA_WEIGHT * DRAG_SENSITIVITY) / stepX;
    const clampedInertia = Math.max(-MAX_SWIPE_SKIP, Math.min(MAX_SWIPE_SKIP, inertiaIndexDelta));
    const projectedIndex = Math.round(virtualIndex + clampedInertia);
    snapToIndex(projectedIndex);
  }

  function snapToIndex(targetIdx) {
    const total = galleryCardsData.length;
    activeIndex = mod(targetIdx, total);
    virtualIndex = activeIndex;
    updateCarousel(virtualIndex, true);
  }

  function handleCardAction(clickedIndex) {
    const total = galleryCardsData.length;
    const currentCenterIdx = mod(Math.round(virtualIndex), total);

    if (clickedIndex === currentCenterIdx) {
      const targetLink = galleryCardsData[clickedIndex].link;
      if (!targetLink) return;
      if (targetLink.startsWith("#")) {
        const targetSection = document.querySelector(targetLink);
        if (targetSection) {
          targetSection.scrollIntoView({ behavior: "smooth" });
        }
      } else {
        window.open(targetLink, "_blank", "noopener,noreferrer");
      }
    } else {
      snapToIndex(clickedIndex);
    }
  }

  /* =====================================================================
   * AI 能力认证 (AI Certifications)
   * 统一复用顶部的 CDN_HOST 常量
   * ===================================================================== */
  const FASTLY_CERT_BASE = CDN_HOST + '/gh/pull-upsocks/my-photo-resume-@main/AI证书/';
  const GITHUB_CERT_RAW_BASE = 'https://raw.githubusercontent.com/pull-upsocks/my-photo-resume-/main/AI证书/';
  
  // 默认使用高速 CDN 线路
  let currentCertSourceMode  = 'fastly'; 

  // 构建 URL
  function buildCertUrl(indexNumber, mode) {
    const fileName = `${indexNumber}.jpg`;
    if (mode === 'raw') {
      return safeEncodeUrl(GITHUB_CERT_RAW_BASE + fileName);
    }
    return safeEncodeUrl(FASTLY_CERT_BASE + fileName);
  }


  /* =====================================================================
   * 竞赛经历与 PDF (统一复用 CDN_HOST 加速)
   * ===================================================================== */
  const FASTLY_COMPETITION_BASE = CDN_HOST + '/gh/pull-upsocks/my-photo-resume-@main/先进机器人与仿真技术大赛/';
  
  const { competitionImagesData } = resumeContent;

  // 动态生成画廊内的 HTML
  const competitionGalleryHtml = competitionImagesData.map(item => {
    const imgUrl = safeEncodeUrl(FASTLY_COMPETITION_BASE + item.id + '.jpg');
    return '<div class="exp-gallery-col lb-trigger" data-lb-src="' + imgUrl + '" data-lb-title="' + item.subTitle + '">' +
             '<span class="exp-img-tag ' + item.tagClass + '">' + item.tagText + '</span>' +
             '<img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-idx="comp-' + item.id + '" src="' + imgUrl + '" alt="' + item.title + '" onerror="handleCertImgError(this)">' +
           '</div>';
  }).join('');

  // 同步使用 CDN_HOST 加速 PDF 链接
  const competitionPdfUrl = safeEncodeUrl(CDN_HOST + '/gh/pull-upsocks/my-photo-resume-@main/先进机器人与仿真技术大赛/qualify for the national competition.pdf');
  
  const competitionMediaHtml = '<div class="exp-media-box">' +
    '<a class="link-btn exp-pdf-btn" href="' + competitionPdfUrl + '" target="_blank" rel="noopener noreferrer">' + 
      icons.link + '<span>查看官方国赛入围通知 (PDF)</span>' + 
    '</a>' +
    '<div class="exp-gallery">' + competitionGalleryHtml + '</div>' +
  '</div>';

  /* =====================================================================
   * 创业项目图片与 PDF (统一复用 CDN_HOST 加速)
   * ===================================================================== */
  const startupPdfUrl = safeEncodeUrl(CDN_HOST + '/gh/pull-upsocks/my-photo-resume-@main/创业项目/关于开展2026级本科生“大学第一课”创新创业训练项目申报工作的通知.pdf');
  const startupImgUrl = safeEncodeUrl(CDN_HOST + '/gh/pull-upsocks/my-photo-resume-@main/创业项目/大一项目立项申请.png');

  const startupMediaHtml = '<div class="exp-media-box">' +
    '<a class="link-btn exp-pdf-btn" href="' + startupPdfUrl + '" target="_blank" rel="noopener noreferrer">' + 
      icons.link + '<span>查看官方立项申报通知 (PDF)</span>' + 
    '</a>' +
    '<div class="exp-gallery">' +
      '<div class="exp-gallery-col lb-trigger" data-lb-src="' + startupImgUrl + '" data-lb-title="大一项目立项申请表" data-lb-org="2026级本科生“大学第一课”创新创业训练项目" data-lb-note="立项申请材料">' +
        '<span class="exp-img-tag success">📄 立项申请凭证</span>' +
        '<img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-idx="startup-1" src="' + startupImgUrl + '" alt="大一项目立项申请" onerror="handleCertImgError(this)">' +
      '</div>' +
    '</div>' +
  '</div>';



  const experienceMedia = { competition: competitionMediaHtml, startup: startupMediaHtml };
  const resume = resumeContent.resume;

  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function txt(str) {
    return esc(str).replace(/【待补[^】]*】/g, function (m) {
      return '<span class="placeholder">' + m + '</span>';
    });
  }
  function byId(id) { return document.getElementById(id); }

  function initCoverTransition() {
    var cover = byId('coverScreen');
    var enterBtn = byId('enterMainBtn');
    var backBtn = byId('backCoverBtn');

    function enterMain() {
      cover.classList.add('hidden');
      document.body.classList.remove('cover-locked');
      window.scrollTo({ top: 0, behavior: 'auto' });
      requestAnimationFrame(function () {
        recalcLayoutMetrics();
        updateCarousel(virtualIndex, false);
      });
    }

    function openCover(e) {
      if (e) e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'auto' });
      cover.classList.remove('hidden');
      document.body.classList.add('cover-locked');
    }

    if (enterBtn) enterBtn.addEventListener('click', enterMain);
    if (backBtn) backBtn.addEventListener('click', openCover);

    document.addEventListener('keydown', function (e) {
      if (!cover.classList.contains('hidden') && e.key === 'Enter') {
        enterMain();
      }
    });
  }

  function renderHead(id, title, sub) {
    byId(id).innerHTML =
      '<h2 class="section-title">' + esc(title) + '</h2>' +
      (sub ? '<p class="section-sub">' + esc(sub) + '</p>' : '');
  }

  function renderHighlights() {
    byId('highlightGrid').innerHTML = resume.highlights.map(function (h) {
      return '<article class="hl-card reveal">' +
        '<div class="hl-value">' + esc(h.value) + '</div>' +
        '<div class="hl-label">' + esc(h.label) + '</div>' +
        '<div class="hl-desc">' + esc(h.desc) + '</div>' +
      '</article>';
    }).join('');
  }

  function renderExperience() {
    var mount = byId('experienceTabs');
    mount.innerHTML = '';

    var wrap = document.createElement('div');
    wrap.className = 'tablist-wrap';

    var tablist = document.createElement('div');
    tablist.className = 'tablist';
    tablist.setAttribute('role', 'tablist');

    var indicator = document.createElement('span');
    indicator.className = 'tab-indicator';

    var panels = document.createElement('div');
    panels.className = 'tab-panels';

    var btns = [];
    var panelEls = [];

    resume.experience.forEach(function (group, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tab-btn' + (i === 0 ? ' active' : '');
      btn.textContent = group.label;
      btns.push(btn);

      var panel = document.createElement('div');
      panel.className = 'tab-panel';
      panel.hidden = i !== 0;
      panel.innerHTML = group.items.map(renderExpItem).join('');
      panelEls.push(panel);

      tablist.appendChild(btn);
      panels.appendChild(panel);
    });

    tablist.appendChild(indicator);
    wrap.appendChild(tablist);
    mount.appendChild(wrap);
    mount.appendChild(panels);

    function moveIndicator() {
      var active = tablist.querySelector('.tab-btn.active');
      if (!active || active.offsetWidth === 0) return;
      indicator.style.left = active.offsetLeft + 'px';
      indicator.style.width = active.offsetWidth + 'px';
    }

    function activate(index) {
      btns.forEach(function (b, j) {
        var on = j === index;
        b.classList.toggle('active', on);
        panelEls[j].hidden = !on;
      });
      moveIndicator();
    }

    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { activate(i); });
    });

    requestAnimationFrame(moveIndicator);
    window.addEventListener('resize', function () { requestAnimationFrame(moveIndicator); });
  }

  function renderExpItem(item) {
    return '<article class="exp-item">' +
      '<div class="exp-head">' +
        '<h3 class="exp-role">' + esc(item.role) + '</h3>' +
        '<span class="exp-org">' + esc(item.org) + '</span>' +
        (item.time ? '<span class="exp-time">' + txt(item.time) + '</span>' : '') +
      '</div>' +
      (item.tags && item.tags.length
        ? '<div class="exp-tags">' + item.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>'
        : '') +
      '<ul class="point-list">' +
        item.points.map(function (p) { return '<li>' + txt(p) + '</li>'; }).join('') +
      '</ul>' +
      (experienceMedia[item.media] || '') +
    '</article>';
  }

  function renderProjects() {
    byId('projectGrid').innerHTML = resume.projects.map(function (p) {
      return '<article class="project-card reveal">' +
        '<div class="project-head">' +
          '<h3 class="project-name">' + esc(p.name) + '</h3>' +
          '<div class="project-meta">' + esc(p.meta) + '</div>' +
        '</div>' +
        '<div class="stack-row">' +
          p.stack.map(function (s) { return '<span class="stack">' + esc(s) + '</span>'; }).join('') +
        '</div>' +
        '<ul class="point-list">' +
          p.points.map(function (pt) { return '<li>' + txt(pt) + '</li>'; }).join('') +
        '</ul>' +
        (p.links && p.links.length
          ? '<div class="project-links">' +
              p.links.map(function (l) {
                return '<a class="link-btn" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
                  icons.link + '<span>' + esc(l.label) + '</span></a>';
              }).join('') +
            '</div>'
          : '') +
      '</article>';
    }).join('');
  }

  // 新增：渲染科技视野 (Tech & Horizons) 板块
  function renderHorizons() {
    var mount = byId('horizonsGrid');
    if (!mount || !resume.horizons) return;
    mount.innerHTML = resume.horizons.map(function (h, i) {
      var imgUrl = safeEncodeUrl(h.img);
      return '<article class="horizon-card reveal lb-trigger" data-lb-src="' + imgUrl + '" data-lb-title="' + esc(h.title) + '" data-lb-org="' + esc(h.meta) + '" tabindex="0">' +
        '<div class="horizon-thumb">' +
          '<span class="horizon-badge" data-tone="' + esc(h.tone || 'blue') + '">' + esc(h.badge) + '</span>' +
          '<img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-idx="horizon-' + (i + 1) + '" src="' + imgUrl + '" alt="' + esc(h.title) + '" onerror="handleCertImgError(this)">' +
          '<div class="horizon-thumb-overlay">' +
            '<span class="cert-zoom">点击放大查看高清宫格大图 ↗</span>' +
          '</div>' +
        '</div>' +
        '<div class="horizon-body">' +
          '<div class="horizon-meta">' + esc(h.meta) + '</div>' +
          '<h3 class="horizon-title">' + esc(h.title) + '</h3>' +
          '<div class="stack-row">' +
            h.tags.map(function (t) { return '<span class="stack">' + esc(t) + '</span>'; }).join('') +
          '</div>' +
          '<ul class="point-list">' +
            h.points.map(function (pt) { return '<li>' + txt(pt) + '</li>'; }).join('') +
          '</ul>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function renderSkills() {
    byId('skillGrid').innerHTML = resume.skills.map(function (g) {
      return '<section class="skill-card reveal">' +
        '<h3 class="skill-group">' + esc(g.group) + '</h3>' +
        '<ul class="skill-list">' +
          g.items.map(function (it) {
            return '<li class="skill-item" style="--w:' + it.level + '%">' +
              '<div class="skill-top">' +
                '<span>' + txt(it.name) + '</span>' +
                '<span class="skill-pct">' + it.level + '%</span>' +
              '</div>' +
              '<div class="skill-track"><div class="skill-fill"></div></div>' +
            '</li>';
          }).join('') +
        '</ul>' +
      '</section>';
    }).join('');
  }

  function renderEducation() {
    byId('eduGrid').innerHTML = resume.education.map(function (e) {
      return '<article class="edu-card reveal">' +
        '<div class="edu-head">' +
          '<div>' +
            '<h3 class="edu-school">' + esc(e.school) + '</h3>' +
            '<span class="edu-time">' + esc(e.time) + '</span>' +
          '</div>' +
          '<span class="edu-degree">' + esc(e.degree) + '</span>' +
        '</div>' +
        '<ul class="point-list">' +
          e.lines.map(function (l) { return '<li>' + txt(l) + '</li>'; }).join('') +
        '</ul>' +
      '</article>';
    }).join('');
  }

  let currentLbItems = [];
  let currentLbIndex = 0;

  function renderCertificates() {
    var tones = ['violet','teal','orange','rose','cyan','emerald','amber','slate'];
    // 根据是否具有 certIndex 来判断，有的话就是动态图片
    var galleryItems = resume.certificates.filter(function (c) { return c.certIndex != null; });
    var listItems    = resume.certificates.filter(function (c) { return c.certIndex == null; });

    byId('certGallery').innerHTML = galleryItems.map(function (c, i) {
      var tone = c.tone || tones[i % tones.length];
      var certNum = c.certIndex || (i + 1);
      
      var imgUrl = buildCertUrl(certNum, currentCertSourceMode);
      
      return '<article class="cert-card reveal in lb-trigger" data-lb-src="' + imgUrl + '" data-lb-title="' + esc(c.title) + '" data-lb-org="' + esc(c.org + (c.date ? ' · ' + c.date : '')) + '" data-lb-note="' + esc(c.note || '') + '" tabindex="0">' +
        '<span class="cert-tag" data-tone="' + tone + '">' + esc(c.tag || 'AI') + '</span>' +
        '<div class="cert-thumb">' +
          '<img loading="lazy" decoding="async" referrerpolicy="no-referrer" data-idx="' + certNum + '" src="' + imgUrl + '" alt="' + esc(c.title) + '" onerror="handleCertImgError(this)">' +
          '<div class="cert-thumb-overlay">' +
            '<span class="cert-zoom">查看高清大图</span>' +
          '</div>' +
        '</div>' +
        '<div class="cert-meta">' +
          '<div class="cert-meta-title">' + esc(c.title) + '</div>' +
          '<div class="cert-meta-org">' + esc(c.org) + '</div>' +
          '<div class="cert-meta-foot">' +
            '<span class="cert-meta-date">' + esc(c.date || '') + '</span>' +
            '<span class="cert-meta-hint">查看 →</span>' +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('');

    byId('certList').innerHTML = listItems.map(function (c) {
      return '<article class="cert-item reveal in">' +
        '<span class="cert-icon">' + icons.award + '</span>' +
        '<div class="cert-body">' +
          '<div class="cert-title">' + txt(c.title) + '</div>' +
          '<div class="cert-org">' + txt(c.org) + (c.note ? '<br>' + txt(c.note) : '') + '</div>' +
        '</div>' +
        (c.date ? '<div class="cert-date">' + esc(c.date) + '</div>' : '') +
      '</article>';
    }).join('');
  }

  function initCertSourceSwitcher() {
    var bar = byId('certSourceBar');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('.cert-source-btn');
      if (!btn) return;
      var mode = btn.getAttribute('data-mode');
      if (!mode) return;
      currentCertSourceMode = mode;
      $all('.cert-source-btn', bar).forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      renderCertificates();
    });
  }

  function initLightbox() {
    var lb       = byId('certLightbox');
    var imgEl    = byId('certLbImg');
    var titleEl  = byId('certLbTitle');
    var orgEl    = byId('certLbOrg');
    var noteEl   = byId('certLbNote');
    var cntEl    = byId('certLbCounter');
    var btnClose = byId('certLbClose');
    var btnPrev  = byId('certLbPrev');
    var btnNext  = byId('certLbNext');

    function show(i) {
      if(!currentLbItems.length) return;
      currentLbIndex = (i + currentLbItems.length) % currentLbItems.length;
      var c = currentLbItems[currentLbIndex];
      imgEl.src   = c.src;
      imgEl.alt   = c.title || '';
      titleEl.textContent = c.title || '';
      orgEl.textContent   = c.org || '';
      noteEl.textContent  = c.note || '';
      cntEl.textContent   = (currentLbIndex + 1) + ' / ' + currentLbItems.length;
    }

    function openLb(items, startIndex) {
      currentLbItems = items;
      show(startIndex);
      lb.classList.add('show');
      document.body.style.overflow = 'hidden';
    }

    function closeLb() {
      lb.classList.remove('show');
      document.body.style.overflow = '';
      currentLbItems = [];
    }

    document.addEventListener('click', function(e) {
      var target = e.target.closest('.lb-trigger, .exp-gallery-col');
      if (!target) return;
      
      var src = target.getAttribute('data-lb-src');
      if (!src) return;

      var groupSelector = target.classList.contains('exp-gallery-col') ? '.exp-gallery-col' : '.lb-trigger';
      var container = target.closest('.cert-gallery, .exp-gallery, .horizons-grid');
      var siblings = container ? container.querySelectorAll(groupSelector) : [target];
      
      var items = [];
      var startIndex = 0;
      
      siblings.forEach(function(el, idx) {
        items.push({
          src: el.getAttribute('data-lb-src'),
          title: el.getAttribute('data-lb-title') || '',
          org: el.getAttribute('data-lb-org') || '',
          note: el.getAttribute('data-lb-note') || ''
        });
        if (el === target) startIndex = idx;
      });

      openLb(items, startIndex);
    });

    btnPrev.addEventListener('click', function (e) { e.stopPropagation(); show(currentLbIndex - 1); });
    btnNext.addEventListener('click', function (e) { e.stopPropagation(); show(currentLbIndex + 1); });
    btnClose.addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.classList.contains('cert-lb-stage')) closeLb();
    });
  }

  /* ================= 复制与轻提示 ================= */
  var toastTimer = null;
  function showToast(msg) {
    var t = byId('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1900);
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(okMsg);
      });
    }
  }

  function initCopy() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-copy]') : null;
      if (!btn) return;
      var value = btn.getAttribute('data-copy');
      if (!value) return;
      copyText(value, '已复制：' + value);
    });
  }

  function initScroll() {
    var bar = byId('scrollProgress');
    var toTop = byId('toTop');

    function update() {
      var doc = document.documentElement;
      var scrollTop = window.pageYOffset || doc.scrollTop || 0;
      var height = doc.scrollHeight - doc.clientHeight;
      var pct = height > 0 ? (scrollTop / height) * 100 : 0;
      bar.style.width = pct + '%';
      toTop.classList.toggle('show', scrollTop > 420);
    }

    window.addEventListener('scroll', update, { passive: true });
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    update();
  }

  function initReveal() {
    var els = $all('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in'); });
      $all('.skill-item').forEach(function (el) { el.classList.add('in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.1 });

    els.forEach(function (el) { io.observe(el); });

    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        so.unobserve(en.target);
      });
    }, { threshold: 0.35 });

    $all('.skill-item').forEach(function (el) { so.observe(el); });
  }

  /* =====================================================================
   * 独立封面 3D 景深粒子网络引擎
   * ===================================================================== */
  function initParticles() {
    const canvas = byId('particleCanvas');
    if (!canvas) return;

    const COLOR_START = { r: 0, g: 243, b: 255 };
    const COLOR_END   = { r: 176, g: 38, b: 255 };

    function interpolateColor(t) {
      const r = Math.round(COLOR_START.r + (COLOR_END.r - COLOR_START.r) * t);
      const g = Math.round(COLOR_START.g + (COLOR_END.g - COLOR_START.g) * t);
      const b = Math.round(COLOR_START.b + (COLOR_END.b - COLOR_START.b) * t);
      return { r, g, b, rgbStr: `${r},${g},${b}` };
    }

    class Particle {
      constructor(width, height) {
        this.reset(width, height);
      }

      reset(width, height) {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.z = 0.35 + Math.random() * 0.65;
        const rawRadius = 1 + Math.random() * 2;
        this.radius = rawRadius * (0.55 + 0.45 * this.z);
        const speedScale = 0.22 + this.z * 0.55;
        const angle = Math.random() * Math.PI * 2;
        this.vx = Math.cos(angle) * speedScale;
        this.vy = Math.sin(angle) * speedScale;
        this.px = 0;
        this.py = 0;
        this.brownianAngle = Math.random() * Math.PI * 2;
        this.colorRatio = Math.random();
        this.color = interpolateColor(this.colorRatio);
        this.baseAlpha = 0.35 + this.z * 0.55;
        this.breathPhase = Math.random() * Math.PI * 2;
        this.breathSpeed = 0.02 + Math.random() * 0.03;
        this.alpha = this.baseAlpha;
      }

      update(width, height, mouse) {
        this.breathPhase += this.breathSpeed;
        this.alpha = Math.max(0.15, Math.min(1, this.baseAlpha + Math.sin(this.breathPhase) * 0.22));

        this.brownianAngle += (Math.random() - 0.5) * 0.3;
        const brownianForce = 0.012 * this.z;
        this.vx += Math.cos(this.brownianAngle) * brownianForce;
        this.vy += Math.sin(this.brownianAngle) * brownianForce;

        const maxBaseSpeed = 0.28 + this.z * 0.65;
        const curSpeedSq = this.vx * this.vx + this.vy * this.vy;
        if (curSpeedSq > maxBaseSpeed * maxBaseSpeed) {
          const scale = maxBaseSpeed / Math.sqrt(curSpeedSq);
          this.vx *= scale;
          this.vy *= scale;
        }

        if (mouse.active) {
          const dx = this.x - mouse.x;
          const dy = this.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq > 1 && distSq < mouse.radiusSq) {
            const dist = Math.sqrt(distSq);
            const normX = dx / dist;
            const normY = dy / dist;
            if (dist < 95) {
              const repulse = ((95 - dist) / 95) * 0.42 * this.z;
              this.px += normX * repulse;
              this.py += normY * repulse;
            } else {
              const attract = ((mouse.radius - dist) / mouse.radius) * 0.035 * this.z;
              this.px -= normX * attract;
              this.py -= normY * attract;
            }
          }
        }

        this.x += this.vx + this.px;
        this.y += this.vy + this.py;
        this.px *= 0.91;
        this.py *= 0.91;

        const margin = 15;
        if (this.x < -margin) this.x = width + margin;
        else if (this.x > width + margin) this.x = -margin;
        if (this.y < -margin) this.y = height + margin;
        else if (this.y > height + margin) this.y = -margin;
      }

      draw(ctx) {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${this.color.rgbStr},${this.alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    class SpatialHashGrid {
      constructor(cellSize) {
        this.cellSize = cellSize;
        this.cells = new Map();
      }
      clear() { this.cells.clear(); }
      _key(cx, cy) { return (cx << 16) ^ cy; }
      insert(particle, index) {
        const cx = Math.floor(particle.x / this.cellSize);
        const cy = Math.floor(particle.y / this.cellSize);
        const key = this._key(cx, cy);
        let bucket = this.cells.get(key);
        if (!bucket) { bucket = []; this.cells.set(key, bucket); }
        bucket.push(index);
      }
      queryNeighbors(particle, callback) {
        const cx = Math.floor(particle.x / this.cellSize);
        const cy = Math.floor(particle.y / this.cellSize);
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const bucket = this.cells.get(this._key(cx + dx, cy + dy));
            if (bucket) {
              for (let k = 0; k < bucket.length; k++) callback(bucket[k]);
            }
          }
        }
      }
    }

    class ParticleNetwork {
      constructor(canvasEl) {
        this.canvas = canvasEl;
        this.ctx = canvasEl.getContext('2d');
        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.width = 0;
        this.height = 0;
        this.linkDist = 120;
        this.linkDistSq = this.linkDist * this.linkDist;
        this.grid = new SpatialHashGrid(this.linkDist);
        this.particles = [];
        this.pulses = [];
        this.mouse = { x: -9999, y: -9999, active: false, radius: 175, radiusSq: 175 * 175 };

        this.initEvents();
        this.resize();
        this.animate = this.animate.bind(this);
        window.requestAnimationFrame(this.animate);
      }

      resize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = Math.round(this.width * this.dpr);
        this.canvas.height = Math.round(this.height * this.dpr);
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

        const targetCount = Math.max(55, Math.min(150, Math.round((this.width * this.height) / 9000)));
        this.particles = [];
        for (let i = 0; i < targetCount; i++) {
          this.particles.push(new Particle(this.width, this.height));
        }
      }

      triggerPulse(clickX, clickY) {
        const pulseRadius = 280;
        const pulseRadiusSq = pulseRadius * pulseRadius;
        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          const dx = p.x - clickX;
          const dy = p.y - clickY;
          const distSq = dx * dx + dy * dy;
          if (distSq < pulseRadiusSq) {
            const dist = Math.sqrt(distSq) || 1;
            const burstForce = Math.pow(1 - dist / pulseRadius, 1.35) * 13.5 * p.z;
            p.px += (dx / dist) * burstForce;
            p.py += (dy / dist) * burstForce;
          }
        }
        this.pulses.push({ x: clickX, y: clickY, r: 8, maxR: pulseRadius * 1.05, alpha: 0.75 });
      }

      initEvents() {
        window.addEventListener('resize', () => this.resize());
        window.addEventListener('mousemove', (e) => {
          this.mouse.x = e.clientX;
          this.mouse.y = e.clientY;
          this.mouse.active = true;
        }, { passive: true });
        document.addEventListener('mouseleave', () => { this.mouse.active = false; });
        window.addEventListener('mousedown', (e) => {
          if (document.body.classList.contains('cover-locked')) {
            this.triggerPulse(e.clientX, e.clientY);
          }
        }, { passive: true });
      }

      animate() {
        if (document.body.classList.contains('cover-locked')) {
          const ctx = this.ctx;
          const n = this.particles.length;
          ctx.clearRect(0, 0, this.width, this.height);

          this.grid.clear();
          for (let i = 0; i < n; i++) {
            const p = this.particles[i];
            p.update(this.width, this.height, this.mouse);
            this.grid.insert(p, i);
          }

          ctx.lineWidth = 1;
          for (let i = 0; i < n; i++) {
            const p1 = this.particles[i];
            this.grid.queryNeighbors(p1, (j) => {
              if (j <= i) return;
              const p2 = this.particles[j];
              const dx = p1.x - p2.x;
              const dy = p1.y - p2.y;
              const distSq = dx * dx + dy * dy;
              if (distSq < this.linkDistSq) {
                const dist = Math.sqrt(distSq);
                const lineAlpha = (1 - dist / this.linkDist) * 0.45 * ((p1.z + p2.z) * 0.5);
                if (lineAlpha > 0.02) {
                  const grad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
                  grad.addColorStop(0, `rgba(${p1.color.rgbStr},${lineAlpha.toFixed(3)})`);
                  grad.addColorStop(1, `rgba(${p2.color.rgbStr},${lineAlpha.toFixed(3)})`);
                  ctx.strokeStyle = grad;
                  ctx.beginPath();
                  ctx.moveTo(p1.x, p1.y);
                  ctx.lineTo(p2.x, p2.y);
                  ctx.stroke();
                }
              }
            });
          }

          if (this.mouse.active) {
            for (let i = 0; i < n; i++) {
              const p = this.particles[i];
              const dx = p.x - this.mouse.x;
              const dy = p.y - this.mouse.y;
              const distSq = dx * dx + dy * dy;
              if (distSq < this.mouse.radiusSq) {
                const dist = Math.sqrt(distSq);
                const tractionAlpha = (1 - dist / this.mouse.radius) * 0.68 * p.z;
                ctx.strokeStyle = `rgba(0,243,255,${tractionAlpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(this.mouse.x, this.mouse.y);
                ctx.lineTo(p.x, p.y);
                ctx.stroke();
              }
            }
          }

          for (let i = this.pulses.length - 1; i >= 0; i--) {
            const pulse = this.pulses[i];
            pulse.r += (pulse.maxR - pulse.r) * 0.11 + 2.5;
            pulse.alpha *= 0.92;
            ctx.beginPath();
            ctx.arc(pulse.x, pulse.y, pulse.r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(0,243,255,${pulse.alpha.toFixed(3)})`;
            ctx.stroke();
            if (pulse.alpha < 0.02 || pulse.r >= pulse.maxR) this.pulses.splice(i, 1);
          }

          for (let i = 0; i < n; i++) {
            this.particles[i].draw(ctx);
          }
        }
        window.requestAnimationFrame(this.animate);
      }
    }

    new ParticleNetwork(canvas);
  }

  function initFooter() {
    var now = new Date();
    byId('year').textContent = now.getFullYear();
    byId('updated').textContent = now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0');
  }

  function init() {
    initCoverTransition();
    initCurvedGallery();
    renderHead('headHighlights', '亮点成果', '用可量化的事实说话');
    renderHighlights();
    renderHead('headExperience', '经历', '校园实践与科研启蒙');
    renderExperience();
    renderHead('headProjects', '项目', '从想法到运行，再到部署上线');
    renderProjects();
    renderHead('headHorizons', '科技视野', '峰会交流、名企参访与前沿技术洞察');
    renderHorizons();
    renderHead('headSkills', '技能矩阵', '编程 / 实验 / 工具 / 学科基础');
    renderSkills();
    renderHead('headEducation', '教育与证书', '学习轨迹与权威认证');
    renderEducation();
    renderCertificates();
    initCertSourceSwitcher();
    initLightbox();

    initCopy();
    initScroll();
    initReveal();
    initParticles();
    initFooter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
