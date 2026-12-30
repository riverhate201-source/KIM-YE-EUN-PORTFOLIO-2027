/* 처음 상태로 되돌리기: 이 탭에 저장한 체험판 내용만 지우고 다시 열기 */
const screenFrame = document.querySelectorAll('.screen');
const resetButtons = document.querySelectorAll('.reset');

if (screenFrame.length && resetButtons.length) {
    resetButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            if (!confirm('처음 상태로 되돌릴까요?')) return;

            sessionStorage.clear();
            screenFrame[0].contentWindow.location.replace('./app/index.html');
        });
    });
}

/* PC: 412 x 915 화면을 창 높이에 맞춰 줄이기 (글자가 작아지지 않게 80%까지만) */
const demoMain = document.querySelectorAll('.main');
const demoPhone = document.querySelectorAll('.phone');

function fitPhone() {
    if (!demoMain.length || !demoPhone.length) return;

    const style = getComputedStyle(demoMain[0]);
    const room = demoMain[0].clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - 24;
    const scale = Math.min(1, Math.max(.8, room / 915));

    demoPhone[0].style.setProperty('--scale', scale);
    demoPhone[0].style.setProperty('--screen-h', Math.min(915, Math.floor(room / scale)) + 'px');
}

fitPhone();
window.addEventListener('resize', fitPhone);