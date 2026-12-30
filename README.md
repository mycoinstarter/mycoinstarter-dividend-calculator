# MyCoinStarter – Dividend Income Calculator

A standalone, lightweight edition of the [Dividend Income Calculator](https://mycoinstarter.com/dividend-income-calculator) from [MyCoinStarter](https://mycoinstarter.com/).

MyCoinStarter is a free educational platform for crypto investors, offering investment guides, financial calculators, portfolio planning, exchange comparisons and daily crypto news.

## Features

- Estimate monthly and annual net dividends from an initial investment and monthly contributions.
- Adjust the starting yield, dividend growth, price changes, tax and inflation.
- Compare reinvested dividends with cash payouts on an interactive chart and inspect year-by-year results.
- Calculate the capital needed for a monthly net income goal.
- Switch between 18 currencies (display only, not conversion).
- Export a CSV or PNG and copy a shareable plan link.

## Getting started

Download or clone this project and open `index.html` in your browser. No installation, build, backend, dependencies, API keys or accounts are needed. It also works offline. To host it, serve the repository root as a static website (for example on GitHub Pages or SourceForge project web hosting).

All calculations run in the browser. Shared plans include the values you enter; an offline copy creates a compatible link to the GitHub Pages edition of this calculator.

## Development

The application uses plain HTML, CSS and JavaScript. Run the tests with Node.js:

```bash
node --test tests/*.test.mjs
```

The projections are illustrative, not investment advice. Actual returns vary. The model applies the dividend tax rate you enter and excludes fees.

## Project Links

- [MyCoinStarter](https://mycoinstarter.com/) — Official website and investment tools.
- [GitHub](https://github.com/mycoinstarter/mycoinstarter-dividend-calculator) — Source code and development.
- [SourceForge](https://sourceforge.net/projects/mycoinstarter/) — MyCoinStarter on SourceForge.

## License

MIT for the standalone source code. Brand assets and trademarks are not granted under the software license; see [asset notice](assets/NOTICE.md).
