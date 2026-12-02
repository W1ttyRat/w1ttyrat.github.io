// Types out a reply in the interactive HUD mock when the Session tab opens.
(() => {
    const el = document.getElementById('typed');
    const text = 'Done. The toggle is in place and the choice is saved to localStorage. Running the tests now.';
    let timer;
    document.addEventListener('mock-tab', e => {
        clearInterval(timer);
        if (e.detail !== 'm-chat') return;
        let i = 0;
        el.textContent = '';
        timer = setInterval(() => {
            el.textContent = text.slice(0, ++i);
            if (i >= text.length) { clearInterval(timer); el.classList.remove('typing'); }
        }, 28);
        el.classList.add('typing');
    });
})();
