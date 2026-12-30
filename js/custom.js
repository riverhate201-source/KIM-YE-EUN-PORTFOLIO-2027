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

        // 선이 이어지는 그림은 화면 안으로 더 들어온 뒤에 시작
        const lineObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('show');
                lineObserver.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -25% 0px' });

        upItems.forEach(function (item) {
            if (item.matches('.joins, .path')) lineObserver.observe(item);
            else observer.observe(item);
        });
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


        // 채팅 장면: 휠 한 번에 질문, 또 한 번에 답, 그다음에 넘어감
        const scenes = document.querySelectorAll('.think:not(.end)');
        if (direction > 0 && scenes.length && Math.abs(scenes[0].getBoundingClientRect().top - header[0].offsetHeight) < view / 2) {
            scenes[0].classList.add(scenes[0].classList.contains('done') ? 'end' : 'done');
            moving = true;
            setTimeout(function () { moving = false; }, 900);  // 문장을 읽을 틈
            return;
        }


        // 메뉴 장면: 기존 메뉴가 보이면 휠 한 번에 새 메뉴로, 그다음에 넘어감
        const oldMenus = document.querySelectorAll('.menu-move:not(.go)');
        const toNew = document.querySelectorAll('.menu-move:not(.go) [data-view="new"]');
        if (direction > 0 && oldMenus.length && toNew.length) {
            const menuTop = oldMenus[0].closest('.sec').getBoundingClientRect().top - header[0].offsetHeight;
            if (Math.abs(menuTop) < view / 2) {
                toNew[0].click();
                moving = true;
                setTimeout(function () { moving = false; }, 900);  // 메뉴가 옮겨 갈 틈
                return;
            }
        }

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
    const FAST = 400;  // 마우스를 올렸을 때 속도 (1초에 움직이는 px)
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

        const hall = movie.closest('.scene');
        let timer = 0;

        // 재생: 화면이 까매지고 상영관 불이 꺼진 다음 영상 시작
        btn[0].addEventListener('click', function () {
            clearTimeout(timer);
            movie.classList.add('playing', 'black');
            if (hall) hall.classList.add('dark');
            video[0].preload = 'auto';
            video[0].load();

            timer = setTimeout(function () {
                video[0].controls = true;
                video[0].focus();
                video[0].play().catch(function () { movie.classList.remove('black'); });
            }, 1600);
        });

        // 영상이 나오면 화면이 켜지고, 그 빛이 좌석에 비침
        video[0].addEventListener('playing', function () {
            movie.classList.remove('black');
            if (hall) hall.classList.add('glow');
        });

        // 끝나면 화면과 빛이 천천히 꺼지고, 다 꺼진 뒤에 커버로 바꾼 다음 불을 켬
        video[0].addEventListener('ended', function () {
            movie.classList.add('black');
            video[0].controls = false;
            if (hall) hall.classList.remove('glow');

            timer = setTimeout(function () {
                video[0].load();
                timer = setTimeout(function () {
                    movie.classList.remove('playing', 'black');
                    if (hall) hall.classList.remove('dark');
                }, 400);
            }, 1300);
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

    // 닫기: 사라지는 모션(.closing)이 끝난 다음 창을 닫음
    function closeViewer() {
        if (viewer.classList.contains('closing')) return;
        viewer.classList.add('closing');
        setTimeout(function () {
            viewer.close();
            viewer.classList.remove('closing');
        }, 320);
    }

    // × 버튼, 바깥 누르기, Esc 모두 같은 모션으로 닫기
    viewer.querySelector('.viewer-close').addEventListener('click', closeViewer);
    viewBox.addEventListener('click', function (e) { if (e.target === viewBox) closeViewer(); });
    viewer.addEventListener('cancel', function (e) {
        e.preventDefault();
        closeViewer();
    });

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
            later(function () { screen.classList.remove('open'); }, 3000);
            later(function () { screen.classList.remove('run'); }, 3620);
            later(tapNext, 3800);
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
   21. 모보: 고민 말풍선 → 질문 → 답, 휠을 굴릴 때마다 한 단계씩 (.think)
========================= */
const thinkBoxes = document.querySelectorAll('.think');

if (thinkBoxes.length) {
    const calmThink = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wideThink = window.matchMedia('(min-width: 900px)');

    thinkBoxes.forEach(function (box) {
        const bubbles = box.querySelectorAll('.think-list li');
        if (!bubbles.length || !('IntersectionObserver' in window) || calmThink.matches) {
            box.classList.add('done', 'end');
            return;
        }

        // 뜨는 순서를 섞기
        const order = Array.from(bubbles).sort(function () { return Math.random() - .5; });
        order.forEach(function (bubble, i) { bubble.style.setProperty('--d', (.2 + i * .1) + 's'); });

        function start() {
            box.classList.add('go');
            const endTime = 200 + bubbles.length * 100 + 500;

            // 다 쌓이면 저절로 흐려지고 질문이 나옴. 답은 PC에서는 휠로, 휴대폰에서는 저절로
            setTimeout(function () {
                box.classList.add('done');
                if (wideThink.matches) return;
                setTimeout(function () { box.classList.add('end'); }, 2000);
            }, endTime + 300);
        }

        new IntersectionObserver(function (entries) {
            if (entries[entries.length - 1].isIntersecting && !box.classList.contains('go')) start();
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

/* =========================
   23. 모닝글로리 문제 1: 여섯 개의 문 앞에서 헤매는 커서 (.doors)
========================= */
const doorBoxes = document.querySelectorAll('.doors');

if (doorBoxes.length && 'IntersectionObserver' in window) {
    const calmDoors = window.matchMedia('(prefers-reduced-motion: reduce)');
    // 문 여섯 개의 자리 (그림에서 왼쪽, 위, 높이 %)
    const doorPlaces = [
        [2.2, 14.1, 36.9], [50.9, 14.1, 36.9],
        [2.2, 53, 20.5], [50.9, 53, 20.5],
        [2.2, 75.6, 20.5], [50.9, 75.6, 20.5]
    ];

    doorBoxes.forEach(function (box) {
        const windows = box.querySelectorAll('.doors-win');
        const thinks = box.querySelectorAll('li');
        if (!windows.length || thinks.length !== doorPlaces.length) return;
        let timer = 0;

        // 문 하나를 기웃거리고 생각 하나 띄우기. 여섯 개가 다 차면 잠시 뒤 처음부터
        function lookAt(index) {
            // 지우는 부분
            if (index === thinks.length) {
                timer = setTimeout(function () {
                    thinks.forEach(function (think) { think.classList.remove('on'); });
                    timer = setTimeout(function () { lookAt(0); }, 480);
                }, 3600);
                return;
            }
            windows[0].style.setProperty('--l', doorPlaces[index][0] + '%');
            windows[0].style.setProperty('--t', doorPlaces[index][1] + '%');
            windows[0].style.setProperty('--h', doorPlaces[index][2] + '%');
            timer = setTimeout(function () {
                thinks[index].classList.add('on');
                timer = setTimeout(function () { lookAt(index + 1); }, 640);
            }, 440);
        }

        // 화면에 보일 때만
        new IntersectionObserver(function (entries) {
            clearTimeout(timer);
            if (calmDoors.matches) return;
            thinks.forEach(function (think) { think.classList.remove('on'); });
            if (entries[entries.length - 1].isIntersecting) timer = setTimeout(function () { lookAt(0); }, 600);
        }, { threshold: 0.4 }).observe(box);
    });
}

/* =========================
   25. 모닝글로리 메뉴: 기존 메뉴가 새 메뉴 자리로 (.menu-move)
   (24번은 CSS 모션으로 바뀌어서 지움)
========================= */
const menuBoxes = document.querySelectorAll('.menu-move');

if (menuBoxes.length) {
    const calmMenu = window.matchMedia('(prefers-reduced-motion: reduce)');

    menuBoxes.forEach(function (box) {
        const olds = box.querySelectorAll('.menu-old p, .menu-old ul li');
        const goals = Array.from(box.querySelectorAll('.ia-name, .ia ul li'));
        const btns = box.querySelectorAll('.menu-btns button');
        box.classList.add('go');
        if (!olds.length || !goals.length || !btns.length) return;
        let timer = 0;

        // 화면 모션의 영향을 받지 않게 offset으로 자리 계산
        function spot(el) {
            let x = 0;
            let y = 0;
            while (el && el !== box) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
            return [x, y];
        }

        // 기존 글자마다 새 자리까지의 거리 계산
        function measure() {
            const taken = [];
            olds.forEach(function (item, i) {
                item.style.setProperty('--wait', (i % 7) * 0.02 + 's');
                const goal = goals.find(function (el) { return el.textContent.trim() === item.dataset.to; });
                if (!goal) return;
                // 같은 자리로 모이는 글자는 첫 번째만 끝까지 보이고, 나머지는 가는 길에 사라짐
                item.style.setProperty('--hide', taken.includes(goal) ? '.12s' : '.52s');
                taken.push(goal);
                const from = spot(item);
                const to = spot(goal);
                const isName = goal.classList.contains('ia-name');
                const pad = item.tagName === 'P' ? 12 : 16;
                item.style.setProperty('--x', (to[0] + (isName ? 21 : 24) - from[0] - pad) + 'px');
                item.style.setProperty('--y', (to[1] + goal.offsetHeight / 2 - from[1] - item.offsetHeight / 2) + 'px');
            });
        }

        function show(view) {
            clearTimeout(timer);
            btns.forEach(function (btn) { btn.classList.toggle('on', btn.dataset.view === view); });
            box.classList.toggle('go', view === 'new');
        }

        btns.forEach(function (btn) { btn.addEventListener('click', function () { show(btn.dataset.view); }); });
        measure();
        window.addEventListener('load', measure);
        window.addEventListener('resize', measure);

        if (!('IntersectionObserver' in window) || calmMenu.matches) return;

        // 모션 없이 바로 기존 메뉴로 되돌려 놓기
        function reset() {
            box.classList.add('still');
            show('old');
            void box.offsetWidth;  // 모션 꺼진 상태를 먼저 적용
            box.classList.remove('still');
        }
        reset();

        // 화면에 오면 기존 메뉴를 보여주다가 새 메뉴로, 화면을 벗어나면 미리 되돌려 놓기
        new IntersectionObserver(function (entries) {
            const ratio = entries[entries.length - 1].intersectionRatio;
            if (ratio >= 0.4) {
                measure();
                clearTimeout(timer);
                timer = setTimeout(function () { show('new'); }, 1200);
            } else if (ratio === 0) {
                reset();
            }
        }, { threshold: [0, 0.4] }).observe(box);
    });
}

/* =========================
   26. 모보 개선: 멈춘 사람이 한 명씩 웃게 (.helps)
========================= */
const helpBoxes = document.querySelectorAll('.helps');

if (helpBoxes.length && 'IntersectionObserver' in window) {
    const calmHelp = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wideHelp = window.matchMedia('(min-width: 900px)');

    helpBoxes.forEach(function (box) {
        const cards = box.querySelectorAll('li');
        const btns = box.querySelectorAll('.help-who');
        if (!cards.length || btns.length !== cards.length) return;
        let timers = [];

        function stop() {
            timers.forEach(clearTimeout);
            timers = [];
        }

        // 한 사람 차례: 오른쪽 화면을 바꾸고, 잠시 뒤 해결
        function turn(index, delay) {
            cards.forEach(function (card) { card.classList.remove('on'); });
            void box.offsetWidth;  // 선을 처음부터 채우기
            cards[index].classList.add('on');
            cards[index].classList.remove('later');
            cards[index].classList.add('wait');
            timers.push(setTimeout(function () { cards[index].classList.remove('wait'); }, delay));
        }

        // 처음 모습: 모두 고민하는 중
        function reset() {
            cards.forEach(function (card, i) {
                card.classList.add('wait');
                card.classList.toggle('on', i === 0);
                card.classList.toggle('later', i > 0);
            });
        }

        // 한 사람에 6초씩, 세 명이 끝나면 처음부터 다시
        function play(index) {
            stop();
            if (index === 0) reset();
            turn(index, 1400);
            timers.push(setTimeout(function () { play((index + 1) % cards.length); }, 3400));
        }

        // 사람을 누르면 그 사람부터 이어서 보기
        btns.forEach(function (btn, index) {
            btn.addEventListener('click', function () {
                if (!wideHelp.matches) return;
                stop();
                cards.forEach(function (card, i) {
                    if (i < index) card.classList.remove('wait', 'later');
                    card.classList.remove('on');
                });
                void box.offsetWidth;  // 선을 처음부터 다시 채우기
                if (calmHelp.matches) turn(index, 0);
                else play(index);
            });
        });

        if (calmHelp.matches) return;

        // PC: 화면에 오면 차례로
        new IntersectionObserver(function (entries) {
            if (!wideHelp.matches) return;
            stop();
            if (entries[entries.length - 1].isIntersecting) play(0);
            else reset();
        }, { threshold: 0.4 }).observe(box);

        // 휴대폰: 카드가 화면에 들어올 때마다 그 카드만
        cards.forEach(function (card) {
            let timer = 0;
            new IntersectionObserver(function (entries) {
                if (wideHelp.matches) return;
                clearTimeout(timer);
                card.classList.remove('later');
                card.classList.add('wait');
                if (entries[entries.length - 1].isIntersecting) {
                    timer = setTimeout(function () { card.classList.remove('wait'); }, 1600);
                }
            }, { threshold: 0.3 }).observe(card);
        });
    });
}

/* =========================
   27. 모보: 기능이 큰 글자 위에 쌓이다가 떨어짐 (.turn)
   떨어지고 부딪히는 계산은 Matter.js가 함
========================= */
const turnBoxes = document.querySelectorAll('.turn');

if (turnBoxes.length && window.Matter && 'IntersectionObserver' in window) {
    const calmTurn = window.matchMedia('(prefers-reduced-motion: reduce)');
    const wideTurn = window.matchMedia('(min-width: 900px)');

    turnBoxes.forEach(function (box) {
        const areas = box.querySelectorAll('.turn-more');
        const chips = box.querySelectorAll('.turn-more li');
        const texts = box.querySelectorAll('.turn-big');
        if (!areas.length || !chips.length || !texts.length || calmTurn.matches) return;
        box.classList.add('fall');

        // 떨어지는 가로 자리 (글자 가운데에서 글자 너비의 몇 배만큼 옆인지)
        const spots = [-.12, .14, -.3, .3, 0, -.2, .22, -.4, .4, .06, -.32, .34];
        let frame = 0;

        function stop() {
            cancelAnimationFrame(frame);
            chips.forEach(function (chip) { chip.classList.remove('on'); });
        }

        function start() {
            stop();
            const area = areas[0].getBoundingClientRect();
            const engine = Matter.Engine.create({ enableSleeping: true });
            const solid = { isStatic: true, friction: .5 };

            function addWall(x, y, w, h) {
                Matter.Composite.add(engine.world, Matter.Bodies.rectangle(x + w / 2, y + h / 2, w, h, solid));
            }

            // 바닥과 양옆 벽
            addWall(-200, area.height, area.width + 400, 200);
            addWall(-200, -2000, 200, area.height + 2000);
            addWall(area.width, -2000, 200, area.height + 2000);

            // 큰 글자의 자리 재기
            const size = parseFloat(getComputedStyle(texts[0]).fontSize);
            const range = document.createRange();
            range.selectNodeContents(texts[0]);
            const lines = Array.from(range.getClientRects()).filter(function (line) { return line.width > size; });
            if (!lines.length) return;
            // 올라오는 모션(.up) 중이어도 다 올라온 자리로 계산
            const lift = new DOMMatrix(getComputedStyle(texts[0]).transform).m42;
            const wide = Math.max.apply(null, lines.map(function (line) { return line.width; }));
            const GAP = wideTurn.matches ? 32 : 24;  // 글자와 말풍선 사이 여백
            const top = lines[0].top - area.top - lift + lines[0].height / 2 - size * .44 - GAP;
            const bottom = texts[0].getBoundingClientRect().bottom - area.top - lift;

            // 두 줄을 한 덩어리로 보고, 여백까지 더한 크기로 받침 만들기 (휴대폰은 화면 너비로)
            if (wideTurn.matches) addWall((area.width - wide) / 2 - GAP, top, wide + GAP * 2, bottom - top);
            else addWall(0, top, area.width, bottom - top);

            const middle = area.width / 2;

            // 말풍선 만들기 (화면 위에서 대기)
            const bodies = [];
            chips.forEach(function (chip, i) {
                const w = chip.offsetWidth;
                const h = chip.offsetHeight;
                if (!w) return;  // 휴대폰에서 숨긴 것은 빼기
                const x = Math.min(area.width - w / 2 - 8, Math.max(w / 2 + 8, middle + spots[i % spots.length] * wide));
                const body = Matter.Bodies.rectangle(x, -h, w, h, {
                    angle: (i % 2 ? 1 : -1) * (.06 + (i % 3) * .05),
                    chamfer: { radius: h * .4 },
                    friction: .4,
                    restitution: .16,
                    density: .002
                });
                bodies.push({ chip: chip, body: body, w: w, h: h, time: 300 + bodies.length * 150, on: false });
            });

            // 1초에 60번씩 계산해서 말풍선에 옮겨 적기
            const STEP = 1000 / 60;
            let last = performance.now();
            let passed = 0;
            let rest = 0;

            function draw(now) {
                rest += Math.min(50, now - last);
                last = now;
                while (rest >= STEP) {
                    rest -= STEP;
                    passed += STEP;
                    bodies.forEach(function (item) {
                        if (item.on || passed < item.time) return;
                        item.on = true;
                        item.chip.classList.add('on');
                        Matter.Composite.add(engine.world, item.body);
                    });
                    // 글자가 거꾸로 눕지 않게 오뚝이처럼 바로 세우기
                    bodies.forEach(function (item) {
                        if (!item.on || item.body.isSleeping) return;
                        Matter.Body.setAngularVelocity(item.body, item.body.angularVelocity * .98 - Math.sin(item.body.angle) * .003);
                    });
                    Matter.Engine.update(engine, STEP);
                }
                bodies.forEach(function (item) {
                    const x = item.body.position.x - item.w / 2;
                    const y = item.body.position.y - item.h / 2;
                    item.chip.style.transform = 'translate(' + x + 'px, ' + y + 'px) rotate(' + item.body.angle + 'rad)';
                });
                // 모두 멈추면 계산 끝내기
                const isDone = bodies.every(function (item) { return item.on && item.body.isSleeping; });
                if (!isDone && passed < 12000) frame = requestAnimationFrame(draw);
            }
            frame = requestAnimationFrame(draw);
        }

        // 화면이 거의 다 넘어왔을 때 시작, 완전히 벗어나면 되돌려 놓기
        let isPlaying = false;
        new IntersectionObserver(function (entries) {
            const ratio = entries[entries.length - 1].intersectionRatio;
            if (ratio >= .6 && !isPlaying) { isPlaying = true; start(); }
            if (ratio === 0) { isPlaying = false; stop(); }
        }, { threshold: [0, .6] }).observe(box);

        // 창 너비가 바뀌면 새 자리에 다시 쌓기
        let width = window.innerWidth;
        let timer = 0;
        window.addEventListener('resize', function () {
            if (width === window.innerWidth) return;
            width = window.innerWidth;
            clearTimeout(timer);
            timer = setTimeout(function () { if (isPlaying) start(); }, 300);
        });
    });
}