// Tab wiring, in its own module because two pages need it and only one of them
// gets Tabs.astro's own <script>: a locked post's body is rendered to a string
// by Locked.astro, which drops the component's hoisted script, so that page
// imports this and calls it again after decrypting.
export function initTabs() {
    document.querySelectorAll<HTMLElement>('.tabs:not([data-init])').forEach((tabs) => {
        tabs.dataset.init = '1';
        const nav = tabs.querySelector('.tabs-nav')!;
        const panels = [...tabs.querySelectorAll<HTMLElement>(':scope > .tabs-body > .tab-panel')];
        panels.forEach((panel, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.role = 'tab';
            btn.textContent = panel.dataset.label ?? `tab ${i + 1}`;
            btn.addEventListener('click', () => {
                panels.forEach((p, j) => p.classList.toggle('active', j === i));
                nav.querySelectorAll('button').forEach((b, j) =>
                    b.classList.toggle('active', j === i)
                );
            });
            nav.appendChild(btn);
        });
        panels[0]?.classList.add('active');
        nav.querySelector('button')?.classList.add('active');
    });
}
