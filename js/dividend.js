/* Standalone English UI adapted from the MyCoinStarter online calculator. */
(() => {
    'use strict';
    const { project, capitalFor } = globalThis.MyCoinStarterMath;
    const hosted = 'https://mycoinstarter.github.io/mycoinstarter-dividend-calculator/';
    const byId = (id) => document.getElementById(id);
    const form = byId('ci-form'),
        unit = form.elements.currency,
        goal = document.querySelector('[name=goal]');
    const slider = byId('ci-year'),
        chart = byId('ci-chart');
    const locale = document.documentElement.lang === 'pt' ? 'pt-BR' : document.documentElement.lang;
    const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });
    const axis = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
    let data, mode, money, csv;
    const set = (id, text) => {
        byId(id).textContent = text;
    };

    function draw() {
        const w = chart.clientWidth,
            h = chart.clientHeight;
        if (!w || !data) return;
        const ratio = window.devicePixelRatio || 1;
        chart.width = Math.round(w * ratio);
        chart.height = Math.round(h * ratio);
        const ctx = chart.getContext('2d');
        ctx.scale(ratio, ratio);
        renderChart(ctx, w, h);
    }
    function renderChart(ctx, w, h) {
        const peak = Math.max(1, ...data.flatMap((r) => [r.drip.annual, r.cash.annual]));
        const x = (i) => 64 + ((w - 78) * i) / (data.length - 1);
        const y = (v) => h - 24 - ((h - 36) * v) / peak;
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillStyle = '#49665d';
        for (let i = 0; i <= 4; i++) {
            const v = (peak * i) / 4;
            ctx.fillText(axis.format(v), 0, y(v) + 4, 60);
            ctx.fillStyle = '#dfebe5';
            ctx.fillRect(x(0), y(v), w - 78, 1);
            ctx.fillStyle = '#49665d';
        }
        ctx.textAlign = 'center';
        const ticks = Math.min(data.length - 1, Math.max(1, Math.floor((w - 78) / 50)));
        for (let i = 0; i <= ticks; i++) {
            const year = Math.round((i * (data.length - 1)) / ticks);
            ctx.fillText(year, x(year), h - 4);
        }
        const selected = slider.valueAsNumber;
        ctx.fillStyle = '#a5c7bd';
        ctx.fillRect(x(selected), 10, 1, h - 34);
        for (const [key, color] of [
            ['drip', '#00775c'],
            ['cash', '#ad6609'],
        ]) {
            ctx.beginPath();
            ctx.setLineDash(key === 'cash' ? [6, 4] : []);
            ctx.lineWidth = key === mode ? 3 : 2;
            ctx.strokeStyle = color;
            data.forEach((r, i) => ctx.lineTo(x(i), y(r[key].annual)));
            ctx.stroke();
            if (key === 'drip') {
                ctx.lineTo(x(data.length - 1), y(0));
                ctx.lineTo(x(0), y(0));
                const gradient = ctx.createLinearGradient(0, 0, 0, h);
                gradient.addColorStop(0, '#52e6bb99');
                gradient.addColorStop(1, '#52e6bb08');
                ctx.fillStyle = gradient;
                ctx.fill();
            }
            ctx.beginPath();
            ctx.arc(x(selected), y(data[selected][key].annual), 4, 0, 2 * Math.PI);
            ctx.fillStyle = color;
            ctx.fill();
        }
    }
    function selectYear() {
        if (!data) return;
        const r = data[slider.valueAsNumber],
            result = r[mode];
        set('selected', r.year);
        set('ci-horizon', 'Monthly net dividends · Year ' + r.year);
        set('ci-total', money(result.annual / 12));
        set('paid', money(r.paid));
        for (const id of ['annual', 'balance', 'cash', 'real']) set(id, money(result[id]));
        set('yoc', result.yoc === null ? '—' : percent.format(result.yoc));
        set('di-with', money(r.drip.annual));
        set('di-without', money(r.cash.annual));
        draw();
    }
    function update() {
        const plan = Object.fromEntries(
            [...form.querySelectorAll('input[type=number]')].map((e) => [e.name, e.valueAsNumber]),
        );
        mode = form.elements.drip.checked ? 'drip' : 'cash';
        const digits = ['VND', 'IDR', 'JPY'].includes(unit.value) ? 0 : 2;
        money = new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: unit.value,
            minimumFractionDigits: 0,
            maximumFractionDigits: digits,
        }).format;
        const capital = capitalFor(goal.valueAsNumber, plan.yieldRate, plan.tax);
        const valid =
            goal.validity.valid && form.elements.tax.validity.valid && form.elements.yieldRate.validity.valid;
        byId('impossible').hidden = !valid || capital !== null;
        set('capital', !valid ? '—' : capital === null ? '' : money(capital));
        try {
            if (!form.checkValidity()) throw new RangeError();
            data = project(plan);
        } catch {
            data = null;
        }
        byId('ci-error').hidden = !!data;
        byId('ci-result').hidden = !data;
        byId('ci-csv').disabled = !data;
        byId('rows').replaceChildren();
        byId('ci-more').hidden = !data;
        set('ci-message', 'Plan links include the amounts and rates you enter.');
        set(
            'ci-assume',
            data
                ? 'Dividend growth ' +
                      plan.growth +
                      '% · Price change ' +
                      plan.price +
                      '% · Tax ' +
                      plan.tax +
                      '% · Inflation ' +
                      plan.inflation +
                      '%'
                : '',
        );
        if (!data) return;
        set('ci-unit', unit.value);
        slider.max = plan.years;
        slider.value = plan.years;
        selectYear();
        csv = [[...document.querySelectorAll('#ci th')].map((th) => th.textContent).concat('ISO', 'DRIP')];
        for (const row of data.slice(1)) {
            const v = row[mode];
            const numbers = [row.paid, v.balance, v.annual, v.annual / 12, v.cash];
            csv.push([row.year, ...numbers.map((n) => n.toFixed(2)), unit.value, Number(mode === 'drip')]);
            const tr = byId('rows').insertRow();
            for (const value of [row.year, ...numbers.map((n) => money(n))])
                tr.insertCell().textContent = value;
        }
    }
    byId('ci-csv').onclick = () => {
        if (!data) return;
        const contents = csv
            .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(','))
            .join('\r\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['\ufeff', contents], { type: 'text/csv;charset=utf-8' }));
        a.download = 'MyCoinStarter-dividends-' + unit.value + '.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    const fields = [...form.querySelectorAll('input,select'), goal];
    const notice = (text) => set('ci-message', text);
    function loadPlan() {
        if (location.hash.startsWith('#plan=')) {
            const params = new URLSearchParams(location.hash.slice(6));
            for (const field of fields) {
                const value = params.get(field.name);
                if (field.type === 'checkbox') {
                    field.checked = value === '0' ? false : field.defaultChecked;
                } else {
                    field.value = value ?? '';
                    if (!field.value || !field.validity.valid)
                        field.value = field === unit ? 'USD' : field.defaultValue;
                }
            }
            byId('ci-options').open = true;
        }
        update();
        if (location.hash.startsWith('#plan=') && data) {
            const year = new URLSearchParams(location.hash.slice(6)).get('year');
            if (year !== null && /^\d+$/.test(year) && Number(year) <= Number(slider.max)) {
                slider.value = year;
                selectYear();
            }
        }
    }
    byId('ci-link').onclick = async () => {
        if (!data || !goal.reportValidity()) return;
        const url = new URL(location.protocol === 'file:' ? hosted : location.href);
        const params = new URLSearchParams();
        for (const field of fields)
            params.set(field.name, field.type === 'checkbox' ? Number(field.checked) : field.value);
        params.set('year', slider.value);
        url.search = '';
        url.hash = 'plan=' + params;
        try {
            await navigator.clipboard.writeText(url.href);
            notice('Plan link copied. Anyone with the link can see your inputs.');
        } catch {
            window.prompt('Copy your plan link. It includes your entered amounts and rates.', url.href);
        }
    };
    // Exact standard favicon.svg, embedded only for a safe origin-clean PNG export.
    const brandAsset =
        'data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%0A%20%20%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2218%22%20fill%3D%22%23116b56%22%2F%3E%0A%20%20%3Cg%20transform%3D%22translate(9.6%209.6)%20scale(1.4)%22%20fill%3D%22none%22%20stroke%3D%22%23fff%22%20stroke-width%3D%222.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%0A%20%20%20%20%3Cpath%20d%3D%22M5%2010%2016%204l11%206-11%206L5%2010Zm0%206%2011%206%2011-6M5%2022l11%206%2011-6%22%2F%3E%0A%20%20%3C%2Fg%3E%0A%3C%2Fsvg%3E%0A';
    byId('ci-image').addEventListener('click', async () => {
        if (!data) return;
        const row = data[slider.valueAsNumber];
        const canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 800;
        const c = canvas.getContext('2d');
        c.fillStyle = '#073b32';
        c.fillRect(0, 0, 1200, 800);
        function print(t, x, y, size, color = '#fff') {
            c.font = 'bold ' + size + 'px system-ui, sans-serif';
            c.fillStyle = color;
            c.fillText(t, x, y, 1080);
        }
        const field = (name) => form.elements[name].value;
        print('MyCoinStarter  /  Dividend income', 126, 77, 30, '#a2f4c8');
        print(money(row[mode].annual / 12) + ' per month · Year ' + row.year, 60, 159, 58);
        print(
            unit.value +
                ' · ' +
                (mode === 'drip' ? 'Dividends reinvested' : 'Cash payouts') +
                ' · Starting yield ' +
                field('yieldRate') +
                '% · Tax ' +
                field('tax') +
                '%',
            60,
            214,
            26,
        );
        print(
            'Annual net dividends   /   Reinvested ' +
                money(row.drip.annual) +
                '   /   Cash ' +
                money(row.cash.annual),
            60,
            268,
            24,
            '#a2f4c8',
        );
        c.fillStyle = '#fff';
        c.fillRect(60, 300, 1080, 380);
        c.save();
        c.translate(76, 312);
        c.scale(2, 2);
        renderChart(c, 524, 178);
        c.restore();
        print('Illustrative projection only. Dividends may change.  ·  mycoinstarter.com', 60, 751, 24);
        try {
            const logo = new Image();
            await new Promise((resolve, reject) => {
                logo.onload = resolve;
                logo.onerror = reject;
                logo.src = brandAsset;
            });
            c.drawImage(logo, 60, 35, 48, 48);
        } catch {
            // The export remains usable with the MyCoinStarter wordmark if image decode fails.
        }

        canvas.toBlob((blob) => {
            if (!blob) return notice('Image export unavailable.');
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'MyCoinStarter-dividends-' + unit.value + '.png';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }, 'image/png');
    });
    form.oninput = update;
    form.onsubmit = (e) => {
        e.preventDefault();
        if (data) byId('ci-result').scrollIntoView({ block: 'start' });
    };
    form.onreset = () => {
        goal.value = goal.defaultValue;
        byId('ci-options').open = false;
        if (location.hash.startsWith('#plan=')) {
            try {
                history.replaceState(null, '', location.href.split('#')[0]);
            } catch {
                location.hash = '';
            }
        }
        setTimeout(update, 0);
    };
    goal.oninput = () => {
        const year = slider.value;
        update();
        slider.value = year;
        selectYear();
    };
    slider.oninput = selectYear;
    chart.onclick = (e) => {
        slider.value = Math.round(((e.offsetX - 64) / (chart.clientWidth - 78)) * Number(slider.max));
        selectYear();
    };
    new ResizeObserver(draw).observe(chart);
    window.addEventListener('hashchange', loadPlan);
    loadPlan();
})();
