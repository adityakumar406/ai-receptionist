const navigationItems = [
    {
        href: 'dashboard.html',
        label: 'Dashboard',
        icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="13" width="7" height="8" rx="1.5"/>'
    },
    {
        href: 'calls.html',
        label: 'Calls',
        icon: '<path d="M21 16.4v2.8a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 1.1 3.5 2 2 0 0 1 3.1 1.3h2.8a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L7 9.1a16 16 0 0 0 6 6l1.1-1.1a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.9 2.2Z"/>'
    },
    {
        href: 'messages.html',
        label: 'Messages',
        icon: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>'
    },
    {
        href: 'faqs.html',
        label: 'FAQs',
        icon: '<circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.3 2.3 0 1 1 3.9 1.7c-1.1 1-1.7 1.3-1.7 2.8"/><path d="M12 17h.01"/>'
    },
    {
        href: 'contacts.html',
        label: 'Contacts',
        icon: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M17.5 14a5.5 5.5 0 0 1 4 5.3"/>'
    },
    {
        href: 'urgent.html',
        label: 'Urgent Issues',
        icon: '<path d="m10.3 3.9-8 13.8A2 2 0 0 0 4 20.7h16a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/>'
    },
    {
        href: 'memories.html',
        label: 'AI Memories',
        icon: '<path d="M12 3a3 3 0 0 0-3 3v1H7a2 2 0 0 0-2 2v1H4a2 2 0 0 0 0 4h1v1a2 2 0 0 0 2 2h2v1a3 3 0 0 0 6 0v-1h2a2 2 0 0 0 2-2v-1h1a2 2 0 0 0 0-4h-1V9a2 2 0 0 0-2-2h-2V6a3 3 0 0 0-3-3Z"/><path d="M9 10h.01M15 10h.01M9 14a4 4 0 0 0 6 0"/>'
    },
    {
        href: 'settings.html',
        label: 'Settings',
        icon: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m19.4 15 .1.1a1.8 1.8 0 1 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 1 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 1 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3h-.2a1.8 1.8 0 1 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 1 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 1 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 1 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 1 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z"/>'
    }
];

const icon = (content) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;

const sidebar = document.querySelector('.sidebar');

if (sidebar) {
    const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
    const brand = document.createElement('a');
    brand.className = 'brand-lockup';
    brand.href = './dashboard.html';
    brand.innerHTML = '<span class="brand-mark brand-monogram" aria-hidden="true">AI</span><span><span class="brand-name">AI Receptionist</span><span class="brand-caption">BUSINESS OPERATIONS</span></span>';

    const sectionLabel = document.createElement('p');
    sectionLabel.className = 'nav-caption';
    sectionLabel.textContent = 'Workspace';

    const nav = document.createElement('nav');
    nav.className = 'sidebar-nav';
    nav.setAttribute('aria-label', 'Main navigation');

    navigationItems.forEach((item) => {
        const link = document.createElement('a');
        link.href = `./${item.href}`;
        link.innerHTML = `${icon(item.icon)}<span>${item.label}</span>`;

        if (item.href === currentPage) {
            link.className = 'active';
            link.setAttribute('aria-current', 'page');
        }

        nav.append(link);
    });

    const footer = document.createElement('div');
    footer.className = 'sidebar-note';
    footer.innerHTML = '<span class="sidebar-note-dot" aria-hidden="true"></span><span>AI assistant ready</span>';

    sidebar.id = 'appSidebar';
    sidebar.replaceChildren(brand, sectionLabel, nav, footer);

    const header = document.querySelector(
        '.main-content > .page-header, .main-content > header, .dashboard-main > .dashboard-header, .dashboard-main > .page-actions, .dashboard-main > .page-header, .dashboard-main > .memory-container > .memory-header'
    );

    if (header) {
        const toggle = document.createElement('button');
        toggle.className = 'nav-toggle';
        toggle.type = 'button';
        toggle.setAttribute('aria-label', 'Open navigation');
        toggle.setAttribute('aria-controls', sidebar.id);
        toggle.setAttribute('aria-expanded', 'false');
        toggle.innerHTML = icon('<path d="M4 6h16M4 12h16M4 18h16"/>');
        header.prepend(toggle);

        const backdrop = document.createElement('button');
        backdrop.className = 'sidebar-backdrop';
        backdrop.type = 'button';
        backdrop.tabIndex = -1;
        backdrop.setAttribute('aria-label', 'Close navigation');
        document.body.append(backdrop);

        const closeNavigation = () => {
            document.body.classList.remove('nav-open');
            toggle.setAttribute('aria-expanded', 'false');
            toggle.setAttribute('aria-label', 'Open navigation');
        };

        toggle.addEventListener('click', () => {
            const isOpen = document.body.classList.toggle('nav-open');
            toggle.setAttribute('aria-expanded', String(isOpen));
            toggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
        });

        backdrop.addEventListener('click', closeNavigation);
        nav.addEventListener('click', (event) => {
            if (event.target.closest('a')) closeNavigation();
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') closeNavigation();
        });
    }
}
