// js가 켜져 있다는 표시 (css의 .js .up 모션에 사용)
document.documentElement.classList.add('js');

/* =========================
   1. 메뉴: 지금 보고 있는 위치 표시
========================= */
const header = document.querySelectorAll('.header');
const gnbLinks = document.querySelectorAll('.gnb a');

function markGnb() {
    // 헤더 아래 160px 지점에 걸쳐 있는 섹션을 '지금 보는 곳'으로 판단
    const line = header[0].getBoundingClientRect().bottom + 160;

    gnbLinks.forEach(function (link) {
        const section = document.querySelectorAll(link.getAttribute('href'));
        const fill = link.querySelectorAll('.fill');
        if (!section.length || !fill.length) return;

        const box = section[0].getBoundingClientRect();
        const isOn = box.top <= line && box.bottom > line;

        // 마지막 섹션(소개)은 페이지 끝에서 가득 차도록 길이를 줄여서 계산
        let length = box.height;
        if (link.getAttribute('href') === '#about') length = Math.max(1, box.height - window.innerHeight + 300);

        let progress = 0;
        if (isOn) progress = Math.min(1, Math.max(0, (line - box.top) / length));

        link.classList.toggle('on', isOn);
        if (isOn) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
        fill[0].style.clipPath = 'inset(0 ' + (100 - progress * 100) + '% 0 0)';
    });
}

if (header.length && gnbLinks.length) {
    let waiting = false;
    function onScroll() {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(function () {
            markGnb();
            waiting = false;
        });
    }
    window.addEventListener('scroll', onScroll);
    window.addEventListener('resize', onScroll);
    markGnb();
}

/* =========================
   2. 스크롤하면 스르륵 올라오기 (.up)
========================= */
const upItems = document.querySelectorAll('.up');

if (upItems.length) {
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('show');
                observer.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -10% 0px' });

        upItems.forEach(function (item) { observer.observe(item); });
    } else {
        upItems.forEach(function (item) { item.classList.add('show'); });
    }
}

/* =========================
   3. 모보: 연재 주기 막대 28칸 만들기
========================= */
const laneBars = document.querySelectorAll('.lane-bar');

if (laneBars.length) {
    laneBars.forEach(function (bar) {
        const on = (bar.dataset.on || '').split(',');    // 연재일
        const off = (bar.dataset.off || '').split(',');  // 휴재일

        for (let day = 1; day <= 28; day++) {
            const cell = document.createElement('span');
            if (on.includes(String(day))) cell.className = 'on';
            if (off.includes(String(day))) cell.className = 'off';
            bar.appendChild(cell);
        }
    });
}