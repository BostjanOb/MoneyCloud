import assert from 'node:assert/strict';
import test from 'node:test';
import {
    buildTransactionPriceChartData,
    countBuysBelowCurrentPrice,
    transactionPriceDomain,
} from '../../resources/js/lib/transactionPriceChart.ts';

const purchases = [
    {
        purchased_at: '2026-03-10T10:00:00.000Z',
        price_per_unit: '55000.000',
        quantity: '0.05000000',
        transaction_type: 'sell' as const,
        transaction_type_label: 'Prodaja',
        provider: { name: 'Binance' },
    },
    {
        purchased_at: '2026-01-10T10:00:00.000Z',
        price_per_unit: '40000.000',
        quantity: '0.10000000',
        transaction_type: 'buy' as const,
        transaction_type_label: 'Nakup',
        provider: { name: 'Binance' },
    },
    {
        purchased_at: '2026-02-10T10:00:00.000Z',
        price_per_unit: '60000.000',
        quantity: '0.10000000',
        transaction_type: 'buy' as const,
        transaction_type_label: 'Nakup',
        provider: { name: 'Revolut' },
    },
];

test('transaction chart data is sorted oldest first and carries the current price', () => {
    const chartData = buildTransactionPriceChartData(purchases, '50000.00');

    assert.equal(chartData.length, 3);
    assert.equal(chartData[0]?.price, 40000);
    assert.equal(chartData[1]?.price, 60000);
    assert.equal(chartData[2]?.transactionType, 'sell');
    assert.equal(chartData[0]?.providerName, 'Binance');
    assert.equal(chartData[1]?.providerName, 'Revolut');
    assert.ok(
        chartData.every((point) => point.currentPrice === 50000),
        'every point carries the current price',
    );
    assert.ok(chartData[0]!.timestamp < chartData[1]!.timestamp);
});

test('only buys below the current price are counted, sells are ignored', () => {
    const split = countBuysBelowCurrentPrice(
        buildTransactionPriceChartData(purchases, '50000.00'),
    );

    assert.deepEqual(split, { below: 1, total: 2 });
});

test('buys at exactly the current price do not count as below', () => {
    const split = countBuysBelowCurrentPrice(
        buildTransactionPriceChartData(purchases, '40000.00'),
    );

    assert.deepEqual(split, { below: 0, total: 2 });
});

test('empty transaction lists produce empty chart data and zero counts', () => {
    const chartData = buildTransactionPriceChartData([], '50000.00');

    assert.deepEqual(chartData, []);
    assert.deepEqual(countBuysBelowCurrentPrice(chartData), {
        below: 0,
        total: 0,
    });
});

test('transactions without a provider can be charted', () => {
    const [point] = buildTransactionPriceChartData(
        [
            {
                purchased_at: '2026-01-10T10:00:00.000Z',
                price_per_unit: '199.000',
                quantity: '1.00000000',
                transaction_type: 'buy',
                transaction_type_label: 'Nakup',
            },
        ],
        '252.50',
    );

    assert.equal(point?.price, 199);
    assert.equal(point?.providerName, undefined);
});

test('the price domain includes a current price outside the transaction prices', () => {
    assert.deepEqual(
        transactionPriceDomain(
            buildTransactionPriceChartData(purchases, '75000.00'),
        ),
        [40000, 75000],
    );
    assert.deepEqual(
        transactionPriceDomain(
            buildTransactionPriceChartData(purchases, '30000.00'),
        ),
        [30000, 60000],
    );
});

test('the price domain of a single transaction spans to the current price', () => {
    assert.deepEqual(
        transactionPriceDomain(
            buildTransactionPriceChartData(purchases.slice(0, 1), '50000.00'),
        ),
        [50000, 55000],
    );
});

test('the price domain is undefined without transactions', () => {
    assert.equal(transactionPriceDomain([]), undefined);
});
