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
            // 소개는 푸터까지 한 번에
            if (item.classList.contains('footer') || item.closest('.about')) { stops.push(max); return; }
            // 첫 화면(.hero)은 위에 붙어 있으니 부모(.project) 위치로 계산
            const box = item.classList.contains('hero') ? item.parentElement : item;
            stops.push(Math.min(max, Math.round(box.getBoundingClientRect().top + window.scrollY - (item.classList.contains('full') ? 0 : headerH))));
        });
        // 위치가 거의 같은 영역(소개와 푸터)은 하나로 묶기
        return stops.filter(function (stop, i) { return i === 0 || stop - stops[i - 1] > 8; });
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
            if (!isLast && end - y > 80) moveTo(Math.min(end, y + view * .8));
            else moveTo(stops[now + 1]);
        } else {
            if (y - stops[now] > 4) { moveTo(Math.max(stops[now], y - view * .8)); return; }
            if (now === 0) return;
            // 앞 영역이 화면보다 길면 끝부분부터, 아니면 맨 위로
            const prevEnd = stops[now] - view;
            const isLong = now < stops.length - 1 && prevEnd - stops[now - 1] > 80;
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
const statNums = document.querySelectorAll('.stats strong, .hero-stats strong');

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

if (copyBtns.length) {
    // 화면 아래에 잠깐 떴다 사라지는 알림
    const toast = document.createElement('p');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
    let toastTimer = 0;

    function showToast(text) {
        toast.textContent = text;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2000);
    }

    copyBtns.forEach(function (btn) {
        const mail = btn.dataset.mail;

        btn.addEventListener('click', function () {
            // 복사가 안 되는 브라우저에서는 메일 앱 열기
            if (!navigator.clipboard) { location.href = 'mailto:' + mail; return; }

            navigator.clipboard.writeText(mail).then(
                function () { showToast('이메일 주소가 복사되었습니다'); },
                function () { location.href = 'mailto:' + mail; }
            );
        });
    });
}

/* =========================
   9. 영상: 화면에 보일 때만 재생
========================= */
const videos = document.querySelectorAll('video');

if (videos.length && 'IntersectionObserver' in window) {
    const stopMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const videoObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            const video = entry.target;
            if (!entry.isIntersecting) { video.pause(); return; }
            // .loop-video(소리 없는 짧은 영상)만 저절로 재생
            if (video.classList.contains('loop-video') && !stopMotion.matches) {
                video.play().catch(function () { });
            }
        });
    }, { threshold: 0.2 });
    videos.forEach(function (video) { videoObserver.observe(video); });
}

/* =========================
   10. 영상 재생 버튼 (.movie)
========================= */
const movies = document.querySelectorAll('.movie');

if (movies.length) {
    movies.forEach(function (movie) {
        const video = movie.querySelectorAll('video');
        const btn = movie.querySelectorAll('.movie-play');
        if (!video.length || !btn.length) return;

        btn[0].addEventListener('click', function () {
            movie.classList.add('playing');
            video[0].controls = true;
            video[0].play();
            video[0].focus();
        });

        // 끝나면 처음 커버로 되돌리기
        video[0].addEventListener('ended', function () {
            movie.classList.remove('playing');
            video[0].controls = false;
            video[0].load();
        });
    });
}

/* =========================
   11. 라이트, 다크 바꿔 보기 (.mode)
========================= */
const modeBtns = document.querySelectorAll('.mode-btn');

if (modeBtns.length) {
    modeBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
            const isDark = btn.closest('.mode').classList.toggle('dark');
            btn.setAttribute('aria-checked', String(isDark));
        });
    });
}

/* =========================
   12. 사진 화면에서는 헤더를 투명하게 (.full)
========================= */
if (header.length && document.querySelectorAll('.full').length) {
    // 화면의 y 위치에 사진 영역(.full)이 보이는지 확인
    function isPhoto(y) {
        const now = document.elementsFromPoint(window.innerWidth / 2, y).find(function (item) {
            return item.matches('.full, .sec, .intro, .footer');
        });
        return Boolean(now) && now.classList.contains('full');
    }

    // 헤더의 맨 위와 바로 아래가 모두 사진일 때만 투명하게 (사진끼리 넘어갈 때는 계속 투명)
    function clearHeader() {
        header[0].classList.toggle('clear', isPhoto(1) && isPhoto(header[0].offsetHeight + 2));
    }
    window.addEventListener('scroll', clearHeader);
    window.addEventListener('resize', clearHeader);
    clearHeader();
}

/* =========================
   13. 전과 후 비교 (.slide)
========================= */
const slides = document.querySelectorAll('.slide');

if (slides.length) {
    slides.forEach(function (slide) {
        const input = slide.querySelectorAll('input');
        if (!input.length) return;

        const names = slide.querySelectorAll('.slide-name');

        function setSlide() {
            // 끝까지 거의 다 밀면 완전히 채우기
            if (input[0].value > 98) input[0].value = 100;
            if (input[0].value < 2) input[0].value = 0;
            slide.style.setProperty('--x', input[0].value + '%');

            // 손잡이가 이름 위로 지나가면 그 이름 숨기기 (0: 기존, 1: 리뉴얼)
            if (names.length < 2) return;
            const barX = slide.clientWidth * input[0].value / 100;
            names[0].classList.toggle('off', barX < names[0].offsetLeft + names[0].offsetWidth);
            names[1].classList.toggle('off', barX > names[1].offsetLeft);
        }
        input[0].addEventListener('input', setSlide);

        // 누르거나 끌면 손잡이가 따라오기
        function drag(e) {
            const box = slide.getBoundingClientRect();
            input[0].value = (e.clientX - box.left) / box.width * 100;
            setSlide();
        }
        slide.addEventListener('pointerdown', function (e) {
            slide.setPointerCapture(e.pointerId);
            drag(e);
        });
        slide.addEventListener('pointermove', function (e) {
            if (slide.hasPointerCapture(e.pointerId)) drag(e);
        });
        setSlide();
    });
}

/* =========================
   14. 구매 흐름: 영상이 끝나면 다음 장면으로 (.buy-stage)
========================= */
const stages = document.querySelectorAll('.buy-stage');

if (stages.length) {
    const calmStage = window.matchMedia('(prefers-reduced-motion: reduce)');

    stages.forEach(function (stage) {
        const clips = stage.querySelectorAll('video');
        const btns = stage.querySelectorAll('.stage-list button');
        if (!clips.length || clips.length !== btns.length) return;
        let now = 0;
        let isSeen = false;

        function showClip(index) {
            now = index;
            clips.forEach(function (clip, i) {
                clip.classList.toggle('on', i === now);
                btns[i].classList.toggle('on', i === now);
                if (i !== now) clip.pause();
            });
            if (!isSeen || calmStage.matches) return;
            clips[now].currentTime = 0;
            clips[now].play().catch(function () { });
        }

        btns.forEach(function (btn, i) {
            btn.addEventListener('click', function () { showClip(i); });
            clips[i].addEventListener('ended', function () { showClip((i + 1) % clips.length); });
        });

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                isSeen = entries[entries.length - 1].isIntersecting;
                if (isSeen) showClip(now);
            }, { threshold: 0.4 }).observe(stage);
        }
        showClip(0);
    });
}

/* =========================
   15. 작품 크게 보기 (.photo-link): 새 탭 대신 페이지 안에서 열기
========================= */
const photoLinks = document.querySelectorAll('.photo-link');

if (photoLinks.length && 'HTMLDialogElement' in window) {
    const viewer = document.createElement('dialog');
    viewer.className = 'viewer';
    viewer.setAttribute('aria-label', '작품 크게 보기');
    viewer.innerHTML =
        '<div class="viewer-box"><img alt="작품"></div>' +
        '<div class="viewer-tabs"></div>' +
        '<button class="viewer-close" type="button" aria-label="닫기">×</button>';
    document.body.appendChild(viewer);

    const viewBox = viewer.querySelector('.viewer-box');
    const viewImg = viewer.querySelector('img');
    const viewTabs = viewer.querySelector('.viewer-tabs');
    let links = [];
    let viewNow = 0;

    function showWork(index) {
        viewNow = (index + links.length) % links.length;
        viewBox.classList.remove('zoom');
        viewImg.src = links[viewNow].href;
        viewImg.alt = links[viewNow].dataset.alt || links[viewNow].textContent;
        Array.from(viewTabs.children).forEach(function (tab, i) {
            tab.classList.toggle('on', i === viewNow);
            tab.setAttribute('aria-pressed', String(i === viewNow));
        });
    }

    photoLinks.forEach(function (group) {
        const groupLinks = group.querySelectorAll('a');

        groupLinks.forEach(function (link, i) {
            link.addEventListener('click', function (e) {
                e.preventDefault();
                links = Array.from(groupLinks);
                viewTabs.innerHTML = '';
                links.forEach(function (item, j) {
                    const tab = document.createElement('button');
                    tab.type = 'button';
                    tab.textContent = item.textContent;
                    tab.addEventListener('click', function () { showWork(j); });
                    viewTabs.appendChild(tab);
                });
                showWork(i);
                viewer.showModal();
            });
        });
    });

    // 그림을 누르면 확대, 다시 누르면 원래대로
    viewImg.addEventListener('click', function (e) {
        const box = viewImg.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width;
        const y = (e.clientY - box.top) / box.height;
        if (viewBox.classList.toggle('zoom')) {
            viewBox.scrollLeft = viewImg.offsetWidth * x - viewBox.clientWidth / 2;
            viewBox.scrollTop = viewImg.offsetHeight * y - viewBox.clientHeight / 2;
        }
    });

    // 닫기: × 버튼, 바깥 누르기 (Esc는 브라우저가 닫아 줌)
    viewer.querySelector('.viewer-close').addEventListener('click', function () { viewer.close(); });
    viewBox.addEventListener('click', function (e) { if (e.target === viewBox) viewer.close(); });

    // 창이 열려 있을 때는 뒤쪽 페이지가 넘어가지 않게
    viewer.addEventListener('wheel', function (e) {
        e.stopPropagation();
        if (!viewBox.classList.contains('zoom')) e.preventDefault();
    }, { passive: false });
    viewer.addEventListener('keydown', function (e) {
        e.stopPropagation();
        if (e.key === 'ArrowRight') showWork(viewNow + 1);
        if (e.key === 'ArrowLeft') showWork(viewNow - 1);
    });
}

/* =========================
   16. 모보 문제: 앱 네 개를 차례로 열었다 닫기 (.tap-phone)
========================= */
const tapPhones = document.querySelectorAll('.tap-phone');

if (tapPhones.length) {
    const calmTap = window.matchMedia('(prefers-reduced-motion: reduce)');

    tapPhones.forEach(function (phone) {
        const screens = phone.querySelectorAll('.tap-screen');
        const windows = phone.querySelectorAll('.tap-window');
        const apps = phone.querySelectorAll('.tap-apps li');
        const dots = phone.querySelectorAll('.tap-dot');
        const names = phone.querySelectorAll('.tap-name');
        const covers = phone.querySelectorAll('.tap-cover');
        const tops = phone.querySelectorAll('.tap-msg span');
        const msgs = phone.querySelectorAll('.tap-msg strong');
        if (!screens.length || !windows.length || !apps.length || !dots.length) return;
        if (!names.length || !covers.length || !tops.length || !msgs.length) return;
        if (!('IntersectionObserver' in window)) return;

        const screen = screens[0];
        let now = -1;
        let timers = [];

        function later(run, time) { timers.push(setTimeout(run, time)); }

        // 누를 앱의 자리와 크기를 재서 창의 출발점으로 넘기기
        function ready() {
            const app = apps[now];
            const icons = app.querySelectorAll('i');
            if (!icons.length) return;
            const box = screen.getBoundingClientRect();
            const icon = icons[0].getBoundingClientRect();
            screen.style.setProperty('--x', (icon.left - box.left) + 'px');
            screen.style.setProperty('--y', (icon.top - box.top) + 'px');
            screen.style.setProperty('--s', icon.width / box.width);
            screen.style.setProperty('--half', icon.width / 2 + 'px');
            screen.style.setProperty('--c', app.style.getPropertyValue('--c'));
            names[0].textContent = app.textContent.replace(icons[0].textContent, '');
            covers[0].textContent = icons[0].textContent;
            tops[0].textContent = app.dataset.top;
            msgs[0].textContent = app.dataset.msg;
            windows[0].classList.toggle('grid', now % 2 === 1);
        }

        // 앱 하나: 손끝 이동 → 누르기 → 창 열림 → 읽기 → 창 닫힘 → 다음 앱
        function tapNext() {
            timers = [];
            now = (now + 1) % apps.length;
            ready();
            screen.classList.add('point');
            later(function () { screen.classList.add('press'); }, 480);
            later(function () { screen.classList.remove('press', 'point'); screen.classList.add('run', 'open'); }, 680);
            later(function () { screen.classList.remove('open'); }, 2900);
            later(function () { screen.classList.remove('run'); }, 3480);
            later(tapNext, 3560);
        }

        function stop() {
            timers.forEach(clearTimeout);
            timers = [];
            screen.classList.remove('point', 'press', 'open', 'run');
        }

        // 화면에 보일 때만 움직이기
        new IntersectionObserver(function (entries) {
            const isSeen = entries[entries.length - 1].isIntersecting;
            stop();
            if (!isSeen) return;
            if (calmTap.matches) {
                now = 0;
                ready();
                screen.classList.add('run', 'open');
                return;
            }
            later(tapNext, 700);
        }, { threshold: 0.4 }).observe(phone);
    });
}

/* =========================
   17. 소개와 푸터가 한 화면에 들어오게 푸터 높이 재기
========================= */
const pageFooters = document.querySelectorAll('.footer');

if (pageFooters.length) {
    function setFooterHeight() {
        document.documentElement.style.setProperty('--footer-h', pageFooters[0].offsetHeight + 'px');
    }
    setFooterHeight();
    window.addEventListener('resize', setFooterHeight);
}

/* =========================
   18. 모보 해결: 네이비 상자가 덮었다 내려오면 영상 재생 (.moments)
========================= */
const momentGroups = document.querySelectorAll('.moments');

if (momentGroups.length) {
    momentGroups.forEach(function (group) {
        const btns = group.querySelectorAll('.moment-list button');
        const shots = group.querySelectorAll('.moment-shot');
        const clips = group.querySelectorAll('.moment-shot video');
        const covers = group.querySelectorAll('.moment-cover');
        if (!btns.length || btns.length !== shots.length || btns.length !== clips.length || !covers.length) return;
        let now = 0;
        let timer = 0;
        let playTimer = 0;
        const calmMoment = window.matchMedia('(prefers-reduced-motion: reduce)');

        function showMoment(index) {
            const names = btns[index].querySelectorAll('strong');
            now = index;
            btns.forEach(function (btn, i) { btn.classList.toggle('on', i === now); });

            // 상자에 기능 이름을 적고, 덮었다 내려오는 모션을 처음부터 다시
            if (names.length) covers[0].textContent = names[0].textContent;
            covers[0].classList.remove('move');
            void covers[0].offsetWidth;
            covers[0].classList.add('move');

            // 상자가 다 덮은 순간에 그림 바꾸기
            clearTimeout(timer);
            clearTimeout(playTimer);
            clips.forEach(function (clip) { clip.pause(); });
            timer = setTimeout(function () {
                shots.forEach(function (shot, i) { shot.classList.toggle('on', i === now); });
                if (clips[now].readyState > 0) clips[now].currentTime = 0;
                else clips[now].load();
            }, 480);

            // 상자가 내려오고 나면 영상 재생
            playTimer = setTimeout(function () {
                if (!calmMoment.matches) clips[now].play().catch(function () { });
            }, 1200);
        }

        btns.forEach(function (btn, i) {
            btn.addEventListener('click', function () { if (i !== now) showMoment(i); });
            // 버튼 아래 선이 다 차면 다음으로
            btn.addEventListener('animationend', function (e) {
                if (e.animationName === 'momentBar') showMoment((i + 1) % btns.length);
            });
        });

        // 화면에 보일 때만 선이 차오르게
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                const isSeen = entries[entries.length - 1].isIntersecting;
                if (isSeen && !group.classList.contains('play')) showMoment(now);
                if (!isSeen) {
                    clearTimeout(playTimer);
                    clips.forEach(function (clip) { clip.pause(); });
                }
                group.classList.toggle('play', isSeen);
            }, { threshold: 0.4 }).observe(group);
        }
    });
}

/* =========================
   19. 상영관: 재생 중인 영상 색을 좌석과 벽에 비추기 (.hall-light)
========================= */
const hallLights = document.querySelectorAll('.hall-light canvas');

if (hallLights.length) {
    const calmLight = window.matchMedia('(prefers-reduced-motion: reduce)');

    hallLights.forEach(function (canvas) {
        const video = canvas.closest('.scene').querySelectorAll('video');
        const paint = canvas.getContext('2d');
        if (!video.length || !paint) return;
        let lastPaint = 0;

        // 영상을 아주 작게 그리면 색만 남음. strength가 작을수록 부드럽게 바뀜
        function paintLight(picture, strength) {
            paint.globalAlpha = strength;
            paint.drawImage(picture, 0, 0, canvas.width, canvas.height);
        }

        // 재생 전에는 커버 그림의 색
        const cover = new Image();
        function paintCover() { if (cover.complete && cover.naturalWidth) paintLight(cover, 1); }
        cover.addEventListener('load', paintCover);
        cover.src = video[0].poster;

        // 재생 중에는 1초에 스무 번 정도 색을 새로 담기
        function follow(time) {
            if (video[0].paused || video[0].ended) return;
            if (time - lastPaint > 48) {
                lastPaint = time;
                if (video[0].readyState >= 2) paintLight(video[0], .24);
            }
            requestAnimationFrame(follow);
        }
        video[0].addEventListener('playing', function () { if (!calmLight.matches) requestAnimationFrame(follow); });
        video[0].addEventListener('ended', paintCover);
    });
}

/* =========================
   20. 모보 개선: 전과 후 화면에서 바뀐 자리를 하나씩 짚기 (.fixes)
========================= */
const fixGroups = document.querySelectorAll('.fixes');

if (fixGroups.length) {
    fixGroups.forEach(function (group) {
        const btns = group.querySelectorAll('.fix-list button');
        const befores = group.querySelectorAll('.spot-before');
        const afters = group.querySelectorAll('.spot-after');
        if (!btns.length || !befores.length || !afters.length) return;

        // "왼쪽 위 너비 높이" 숫자를 네모의 자리로 바꾸기
        function moveSpot(spot, place) {
            if (!place) return;
            const n = place.split(' ');
            if (n.length !== 4) return;
            spot.style.setProperty('--x', n[0] + '%');
            spot.style.setProperty('--y', n[1] + '%');
            spot.style.setProperty('--w2', n[2] + '%');
            spot.style.setProperty('--h', n[3] + '%');
        }

        function showFix(index) {
            btns.forEach(function (btn, i) { btn.classList.toggle('on', i === index); });
            moveSpot(befores[0], btns[index].dataset.before);
            moveSpot(afters[0], btns[index].dataset.after);
            group.classList.toggle('group', btns[index].dataset.group === 'true');
        }

        btns.forEach(function (btn, i) {
            btn.addEventListener('click', function () { showFix(i); });
            // 버튼 아래 선이 다 차면 다음 개선점으로
            btn.addEventListener('animationend', function (e) {
                if (e.animationName === 'momentBar') showFix((i + 1) % btns.length);
            });
        });
        showFix(0);

        // 화면에 보일 때만 선이 차오르게
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                const isSeen = entries[entries.length - 1].isIntersecting;
                group.classList.toggle('play', isSeen);
                if (isSeen) group.classList.add('ready');
            }, { threshold: 0.4 }).observe(group);
        } else {
            group.classList.add('ready');
        }
    });
}

/* =========================
   21. 모보: 고민 말풍선이 쌓였다가 흐려지고, 해결로 넘어가기 (.think)
========================= */
const thinkBoxes = document.querySelectorAll('.think');

if (thinkBoxes.length) {
    const calmThink = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wideThink = window.matchMedia('(min-width: 900px)');
    const autoNext = true;   // 저절로 넘어가지 않게 하려면 false
    const readTime = 6700;   // 문장이 뜬 뒤 기다리는 시간 (1000 = 1초)

    thinkBoxes.forEach(function (box) {
        const bubbles = box.querySelectorAll('.think-list li');
        if (!bubbles.length || !('IntersectionObserver' in window) || calmThink.matches) {
            box.classList.add('done');
            return;
        }
        let isSeen = false;
        let isTouched = false;   // 기다리는 동안 직접 움직였는지

        // 뜨는 순서를 섞기
        const order = Array.from(bubbles).sort(function () { return Math.random() - .5; });
        order.forEach(function (bubble, i) { bubble.style.setProperty('--d', (.2 + i * .24) + 's'); });

        ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (name) {
            window.addEventListener(name, function (e) { if (e.isTrusted) isTouched = true; }, { passive: true });
        });

        function start() {
            box.classList.add('go');
            isTouched = false;
            const endTime = 200 + bubbles.length * 240 + 900;

            // 다 쌓이면 흐려지고 문장이 뜸
            setTimeout(function () {
                box.classList.add('done');
                if (!autoNext || !wideThink.matches) return;
                setTimeout(function () {
                    // 아직 이 화면을 보고 있고, 직접 움직이지 않았을 때만 한 번 넘기기
                    if (!isSeen || isTouched) return;
                    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true }));
                }, readTime);
            }, endTime);
        }

        new IntersectionObserver(function (entries) {
            isSeen = entries[entries.length - 1].isIntersecting;
            if (isSeen && !box.classList.contains('go')) start();
        }, { threshold: 0.6 }).observe(box);
    });
}

/* =========================
   22. 모보 문제: 표가 쌓일수록 어지러워지는 사람 (.dizzy)
========================= */
const dizzyBoxes = document.querySelectorAll('.dizzy');

if (dizzyBoxes.length) {
    const calmDizzy = window.matchMedia('(prefers-reduced-motion: reduce)');

    dizzyBoxes.forEach(function (box) {
        // 표가 끊기지 않고 이어지게 한 벌씩 더 붙이기
        box.querySelectorAll('.dizzy-col').forEach(function (col) { col.innerHTML = col.innerHTML.repeat(4); });

        if (!('IntersectionObserver' in window) || calmDizzy.matches) {
            box.dataset.step = '3';
            return;
        }
        let timers = [];

        // 화면에 올 때마다 멀쩡한 표정부터: 2.2초 뒤 걱정, 4.6초 뒤 빙글빙글
        new IntersectionObserver(function (entries) {
            timers.forEach(clearTimeout);
            box.dataset.step = '1';
            if (!entries[entries.length - 1].isIntersecting) return;
            timers = [
                setTimeout(function () { box.dataset.step = '2'; }, 1200),
                setTimeout(function () { box.dataset.step = '3'; }, 2600)
            ];
        }, { threshold: 0.4 }).observe(box);
    });
}