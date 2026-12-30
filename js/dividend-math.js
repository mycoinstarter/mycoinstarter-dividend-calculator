// Normalize the starting price to 1. Contributions and purchases happen
// after each month's distribution. Neither appreciation nor DPS includes DRIP.
function capitalFor(goal, yieldRate, tax) {
    const net = (yieldRate / 100) * (1 - tax / 100);
    return goal === 0 ? 0 : net > 0 ? (goal * 12) / net : null;
}

function project({ initial, monthly, years, yieldRate, growth, price, tax, inflation }) {
    if (
        ![initial, monthly, years, yieldRate, growth, price, tax, inflation].every(Number.isFinite) ||
        !Number.isInteger(years) ||
        years < 1 ||
        years > 80 ||
        initial < 0 ||
        monthly < 0 ||
        yieldRate < 0 ||
        yieldRate > 100 ||
        tax < 0 ||
        tax > 100 ||
        Math.abs(growth) > 50 ||
        Math.abs(price) > 50 ||
        inflation < -5 ||
        inflation > 30
    )
        throw new RangeError();
    const rows = [];
    let dripShares = initial,
        cashShares = initial,
        withdrawn = 0;
    for (let m = 0; m <= years * 12; m++) {
        const t = m / 12;
        const quote = (1 + price / 100) ** t;
        const netDps = (yieldRate / 100) * (1 - tax / 100) * (1 + growth / 100) ** t;
        if (m) {
            withdrawn += (cashShares * netDps) / 12;
            cashShares += monthly / quote;
            dripShares += (monthly + (dripShares * netDps) / 12) / quote;
        }
        if (m % 12) continue;
        const paid = initial + monthly * m;
        function snapshot(shares, cash) {
            const annual = shares * netDps,
                balance = shares * quote;
            const real = annual / 12 / (1 + inflation / 100) ** t;
            if (!(Math.max(balance, annual, cash, real) < 1e20)) throw new RangeError();
            return { annual, balance, cash, real, yoc: paid ? annual / paid : null };
        }
        rows.push({ year: t, paid, drip: snapshot(dripShares, 0), cash: snapshot(cashShares, withdrawn) });
    }
    return rows;
}

// Classic script for offline file:// use, CommonJS export for Node tests.
if (typeof module !== 'undefined' && module.exports) module.exports = { project, capitalFor };
else globalThis.MyCoinStarterMath = Object.freeze({ project, capitalFor });
