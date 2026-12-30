/* =========================
   모보 체험판 (포트폴리오용)
   - 모보의 다른 스크립트보다 먼저 실행됨
   - 예시 작품을 넣고, 실제 서비스와 이어지는 기능은 꺼 둠
========================= */
(function () {
    /* 1. 저장 위치: 이 탭에서만 기억하고, 탭을 닫으면 사라짐 */
    Object.defineProperty(window, 'localStorage', { value: window.sessionStorage, configurable: true });
    const box = window.sessionStorage;

    /* 2. 오프라인 저장(서비스 워커)과 사진 서버 업로드 끄기 */
    if (window.ServiceWorkerContainer) {
        ServiceWorkerContainer.prototype.register = function () {
            return Promise.reject(new Error('체험판에서는 사용하지 않아요.'));
        };
    }

    document.addEventListener('DOMContentLoaded', function () {
        window.uploadImageToImgBB = function (image) { return Promise.resolve(image); };
        window.silentAutoMigrateToImgBB = function () { return Promise.resolve(); };
    });

    /* 3. 처음 한 번만 예시 데이터 넣기 */
    if (box.getItem('moboDemoReady') === '1') return;

    const DAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

    // 모보와 같은 기준: 한국 시간, 밤 10시부터는 다음 날
    const now = new Date();
    const korea = new Date(now.getTime() + (now.getTimezoneOffset() + 540) * 60000);
    const today = new Date(korea);
    if (today.getHours() >= 22) today.setDate(today.getDate() + 1);

    function text(date) {
        return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
    }

    function after(count) {
        const date = new Date(today);
        date.setDate(date.getDate() + count);
        return date;
    }

    /* 예시 작품: on은 오늘부터 며칠 뒤에 연재하는지 (0 = 오늘) */
    const works = {
        lezhin: [
            { title: '새벽 세 시 편의점', img: 'store', coin: 3, progress: '24화', on: [0, 3, 5] },
            { title: '고양이 세무사', img: 'cat', coin: 3, progress: '41화', on: [0, 2, 5], cycle: '4연 1휴 2주차' },
            { title: '별 수리공', img: 'starfix', coin: 2, progress: '8화', on: [0, 2, 6] },
            { title: '도서관의 유령', img: 'ghost', coin: 3, progress: '15화', on: [1, 3, 4] },
            { title: '옥상 천문대', img: 'telescope', coin: 3, progress: '33화', on: [1, 4, 6], back: 6 }
        ],
        bomtoon: [
            { title: '달빛 우체국', img: 'moonpost', coin: 3, progress: '52화', on: [0, 3, 4] },
            { title: '오후의 온실', img: 'greenhouse', coin: 2, progress: '19화', on: [0, 2, 6] },
            { title: '종이비행기', img: 'plane', coin: 3, progress: '6화', on: [1, 3, 5] }
        ],
        ridi: [
            { title: '구름 세탁소', img: 'laundry', coin: 300, progress: '27화', on: [0, 3, 4, 6] },
            { title: '겨울 정류장', img: 'busstop', coin: 300, progress: '11화', on: [1, 2, 5] }
        ],
        mrblue: [
            { title: '작은 섬 우체부', img: 'island', coin: 200, progress: '38화', on: [0, 1, 4] },
            { title: '느린 우편함', img: 'mailbox', coin: 200, progress: '14화', on: [2, 3, 5, 6] }
        ]
    };

    const state = {};

    Object.keys(works).forEach(function (platform) {
        const list = { '10일 연재': [], '격주 연재': [] };
        DAYS.forEach(function (day) { list[day] = []; });

        works[platform].forEach(function (work, index) {
            work.on.forEach(function (count) {
                list[DAYS[after(count).getDay()]].push({
                    id: 'demo_' + platform + '_' + index,
                    title: work.title,
                    url: '',
                    cycle: work.cycle || '',
                    coin: work.coin,
                    progress: work.progress,
                    status: work.back ? '휴재' : '연재중',
                    img: './images/demo/' + work.img + '.webp',
                    time: '',
                    lastDeductDate: '',
                    registeredOn: text(after(-30)),
                    breakDate: work.back ? text(after(work.back)) : ''
                });
            });
        });

        state[platform] = list;
    });

    const monday = after(today.getDay() === 0 ? -6 : 1 - today.getDay());

    const values = {
        WEBTOON_APP_STABLE_V1: JSON.stringify({
            state: state,
            lWallet: 32, bWallet: 18, rWallet: 2400, mWallet: 1600,
            theme: 'light',
            platformOrder: ['lezhin', 'bomtoon', 'ridi', 'mrblue'],
            weeklySpent: 14, weeklySpentWon: 800
        }),
        theme: 'light',

        // 밀린 정산, 백업, 출석, 업데이트 안내가 뜨지 않게
        currentWeekStr: text(monday),
        lastCheckDate: text(today),
        lastBackupDate: String(Date.now()),
        lastAttendDate: korea.getFullYear() + '-' + (korea.getMonth() + 1) + '-' + korea.getDate(),
        lezhinAttend: 'true',
        bomtoonAttend: 'true',
        lastSeenUpdateId: '99999999999999',

        // 처음 소개와 튜토리얼이 뜨지 않게
        moboReleaseAudienceV1: 'existing',
        moboReturnLegacyCheckedV1: '1',
        moboReturnLastOpenedAt: String(Date.now()),
        moboIntroSeenV1: '1',
        moboWebWelcomeSeenV1: '1',
        moboAppWelcomeSeenV1: '1',
        moboTourCompletedV1: '1',
        moboWorkScheduleTipSeenV1: '1',
        moboBackupGuideSeenV1: '1',
        moboMiniGuideSeenV1: JSON.stringify([
            'work-add', 'work-schedule', 'work-batch', 'work-ten', 'work-return', 'work-cycle', 'wallet-expire',
            'tab-break', 'tab-complete', 'tab-biweekly', 'tab-ten-day', 'attendance', 'today-deduction',
            'monthly-report', 'work-card-preview', 'webtoon-day-clock', 'notification-settings', 'past-deduction',
            'work-cleanup', 'hiatus-cleanup', 'pending-schedule', 'menu-help'
        ].reduce(function (all, key) { all[key] = true; return all; }, {})),

        moboDemoReady: '1'
    };

    Object.keys(values).forEach(function (key) { box.setItem(key, values[key]); });
}());
