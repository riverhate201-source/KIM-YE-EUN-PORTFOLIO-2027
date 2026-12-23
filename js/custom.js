// js가 켜져 있다는 표시 (css의 .js .up 모션에 사용)
document.documentElement.classList.add('js');

/* =========================
   0. 새로고침하면 맨 처음(인트로)부터 보기
========================= */
// 브라우저가 보던 위치를 기억했다가 되돌리는 기능 끄기
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

const pageLoad = performance.getEntriesByType('navigation');

if (pageLoad.length && pageLoad[0].type === 'reload') {
    // 메뉴를 눌러 주소 끝에 #mobo 등이 붙어 있으면 떼어 내기
    history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo({ top: 0, behavior: 'instant' });
}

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
        }, { rootMargin: '0px' });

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

/* =========================
   4. 휴대폰 세 대 모이기 (.phones)
========================= */
const phoneGroups = document.querySelectorAll('.phones, .devices');

if (phoneGroups.length) {
    if ('IntersectionObserver' in window) {
        const phoneObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('show');
                phoneObserver.unobserve(entry.target);
            });
        }, { threshold: 0.4 });  // 40% 보이면 시작

        phoneGroups.forEach(function (group) { phoneObserver.observe(group); });
    } else {
        phoneGroups.forEach(function (group) { group.classList.add('show'); });
    }
}

/* =========================
   5. 휠 한 번에 한 영역씩 넘기기 (넓은 화면만)
========================= */
const pageItems = document.querySelectorAll('.intro, .hero, .sec, .footer');

if (header.length && pageItems.length) {
    const wide = window.matchMedia('(min-width: 900px)');
    const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const moveTime = 900;  // 넘어가는 시간 (1000 = 1초)
    let moving = false;
    let lastTime = 0;
    let lastPower = 0;

    // 각 영역이 시작되는 스크롤 위치
    function getStops() {
        const headerH = header[0].offsetHeight;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const stops = [];

        pageItems.forEach(function (item) {
            if (item.classList.contains('intro')) { stops.push(0); return; }
            if (item.classList.contains('footer')) { stops.push(max); return; }
            // 첫 화면(.hero)은 위에 붙어 있으니 부모(.project) 위치로 계산
            const box = item.classList.contains('hero') ? item.parentElement : item;
            stops.push(Math.min(max, Math.round(box.getBoundingClientRect().top + window.scrollY - headerH)));
        });
        return stops;
    }

    // 부드럽게 이동
    function moveTo(target) {
        const start = window.scrollY;
        const startTime = performance.now();
        moving = true;

        function step(now) {
            if (!moving) return;
            const t = Math.min(1, Math.max(0, (now - startTime) / moveTime));
            const ease = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            window.scrollTo({ top: start + (target - start) * ease, behavior: 'instant' });
            if (t < 1) requestAnimationFrame(step);
            else moving = false;
        }
        requestAnimationFrame(step);
    }

    // direction: 1이면 아래로, -1이면 위로
    function movePage(direction) {
        const stops = getStops();
        const view = window.innerHeight - header[0].offsetHeight;
        const y = window.scrollY;
        let now = 0;
        stops.forEach(function (stop, i) { if (stop <= y + 4) now = i; });

        if (direction > 0) {
            if (now === stops.length - 1) return;
            // 화면보다 긴 영역은 끝까지 보여준 다음에 넘어감
            const isLast = now === stops.length - 2;
            const end = isLast ? stops[now + 1] : stops[now + 1] - view;
            if (!isLast && end - y > 40) moveTo(Math.min(end, y + view * .8));
            else moveTo(stops[now + 1]);
        } else {
            if (y - stops[now] > 4) { moveTo(Math.max(stops[now], y - view * .8)); return; }
            if (now === 0) return;
            // 앞 영역이 화면보다 길면 끝부분부터, 아니면 맨 위로
            const prevEnd = stops[now] - view;
            const isLong = now < stops.length - 1 && prevEnd - stops[now - 1] > 40;
            moveTo(isLong ? prevEnd : stops[now - 1]);
        }
    }

    function canMove() { return wide.matches && !lessMotion.matches; }

    window.addEventListener('wheel', function (e) {
        if (!canMove() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();

        // 노트북 터치패드는 손을 떼도 신호가 이어지므로, 약해지는 신호는 무시
        const time = performance.now();
        const power = Math.abs(e.deltaY);
        const isLeftover = time - lastTime < 120 && (power < lastPower || power < 50);
        lastTime = time;
        lastPower = power;

        if (moving || isLeftover || !power) return;
        movePage(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });

    window.addEventListener('keydown', function (e) {
        if (!canMove() || e.ctrlKey || e.altKey || e.metaKey) return;
        if (e.target.closest('input, textarea, select, video')) return;
        if (e.key === ' ' && e.target.closest('a, button')) return;

        let direction = 0;
        if (e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) direction = 1;
        if (e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) direction = -1;
        if (!direction) return;
        e.preventDefault();
        if (!moving) movePage(direction);
    });

    // 메뉴를 누르면 넘어가던 동작을 멈추고 메뉴 위치로
    document.addEventListener('click', function (e) {
        if (e.target.closest('a[href^="#"]')) moving = false;
    });
}

/* =========================
   6. 숫자가 굴러가며 멈추기 (.stats strong)
========================= */
const statNums = document.querySelectorAll('.stats strong');

if (statNums.length) {
    statNums.forEach(function (item) {
        const text = item.textContent;
        let order = 0;

        // 스크린리더는 원래 글자를 그대로 읽음
        const blind = document.createElement('span');
        blind.className = 'blind';
        blind.textContent = text;

        const roll = document.createElement('span');
        roll.className = 'roll';
        roll.setAttribute('aria-hidden', 'true');

        text.split('').forEach(function (letter) {
            const box = document.createElement('span');

            if (/[0-9]/.test(letter)) {
                // 0~9를 두 번 이어 붙인 긴 줄을 만들고, 한 바퀴 돈 뒤 그 숫자에서 멈춤
                const strip = document.createElement('span');
                for (let i = 0; i < 20; i++) {
                    const num = document.createElement('b');
                    num.textContent = i % 10;
                    strip.appendChild(num);
                }
                box.className = 'roll-num';
                strip.className = 'roll-strip';
                strip.style.setProperty('--n', 10 + Number(letter));
                strip.style.setProperty('--delay', (.3 + order * .15) + 's');
                box.appendChild(strip);
                order++;
            } else {
                box.textContent = letter;
            }
            roll.appendChild(box);
        });

        item.textContent = '';
        item.append(blind, roll);
    });
}

/* =========================
   7. 긴 페이지 보기 (.long-page)
   마우스를 위쪽에 두면 위로, 아래쪽에 두면 아래로 빠르게 이동
========================= */
const longPages = document.querySelectorAll('.long-page');

if (longPages.length) {
    const FAST = 1100;  // 마우스를 올렸을 때 속도 (1초에 움직이는 px)
    const SLOW = 40;    // 가만히 둘 때 속도
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    longPages.forEach(function (box) {
        const img = box.querySelectorAll('img');
        const cursor = box.querySelectorAll('.long-cursor');
        if (!img.length || !cursor.length) return;

        let y = 0;          // 지금 내려온 거리
        let speed = 0;      // 지금 속도
        let auto = 1;       // 가만히 둘 때 방향 (1 아래, -1 위)
        let hover = 0;      // 마우스 방향 (0이면 안 올린 상태)
        let running = false;
        let last = 0;

        function getMax() { return Math.max(0, img[0].offsetHeight - box.clientHeight); }

        function draw(now) {
            if (!running) return;
            const time = Math.min(.05, (now - last) / 1000);
            last = now;
            const max = getMax();

            // 속도를 갑자기 바꾸지 않고 부드럽게 따라가게
            const goal = hover ? hover * FAST : (calm.matches ? 0 : auto * SLOW);
            speed += (goal - speed) * Math.min(1, time * 8);
            y = Math.min(max, Math.max(0, y + speed * time));

            if (y >= max) auto = -1;
            if (y <= 0) auto = 1;
            img[0].style.transform = 'translateY(' + -y + 'px)';
            cursor[0].classList.toggle('end', (hover > 0 && y >= max) || (hover < 0 && y <= 0));
            requestAnimationFrame(draw);
        }

        function follow(e) {
            if (e.pointerType !== 'mouse') return;
            const area = box.getBoundingClientRect();
            const x = e.clientX - area.left;
            const top = e.clientY - area.top;
            hover = top > area.height / 2 ? 1 : -1;
            cursor[0].style.transform = 'translate(' + x + 'px, ' + top + 'px)';
            cursor[0].classList.toggle('up-side', hover < 0);
            box.classList.add('on');
        }

        box.addEventListener('pointerenter', follow);
        box.addEventListener('pointermove', follow);
        box.addEventListener('pointerleave', function () {
            hover = 0;
            box.classList.remove('on');
        });

        // 화면에 보일 때만 움직이기
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                const isSeen = entries[entries.length - 1].isIntersecting;
                if (isSeen && !running) {
                    running = true;
                    last = performance.now();
                    requestAnimationFrame(draw);
                }
                if (!isSeen) running = false;
            }).observe(box);
        }
    });
}

/* =========================
   8. 이메일 복사 (.copy-mail)
========================= */
const copyBtns = document.querySelectorAll('.copy-mail');
const copyMsg = document.querySelectorAll('.copy-msg');

if (copyBtns.length) {
    copyBtns.forEach(function (btn) {
        const mail = btn.dataset.mail;

        btn.addEventListener('click', function () {
            // 복사가 안 되는 브라우저에서는 메일 앱 열기
            if (!navigator.clipboard) { location.href = 'mailto:' + mail; return; }

            navigator.clipboard.writeText(mail).then(function () {
                btn.style.minWidth = btn.offsetWidth + 'px';  // 글자가 바뀌어도 버튼 폭 유지
                btn.textContent = '이메일을 복사했어요';
                if (copyMsg.length) copyMsg[0].textContent = '이메일을 복사했어요';
                setTimeout(function () {
                    btn.textContent = mail;
                    if (copyMsg.length) copyMsg[0].textContent = '';
                }, 2000);
            }, function () { location.href = 'mailto:' + mail; });
        });
    });
}

/* =========================
   9. 영상: 화면에서 벗어나면 멈추기
========================= */
const videos = document.querySelectorAll('video');

if (videos.length && 'IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) entry.target.pause();
        });
    });
    videos.forEach(function (video) { videoObserver.observe(video); });
}