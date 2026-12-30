const {describe, it} = require('node:test');
const assert = require('node:assert');
const path = require('path');

const mock = (file, exports) => {
	let id = file.startsWith('.') ? path.resolve(__dirname, file) : require.resolve(file);
	require.cache[id] = {id, filename: id, loaded: true, exports};
};
mock('js-desktop-base', {httpRequest: {}});
mock('../src/services/apiConstants.js', {});
mock('../src/services/tradeQuery/TradeQuerySearcher.js', class {});
mock('../src/services/tradeQuery/TradeQueryItemGetter.js', class {});
mock('../src/services/ItemData.js', class {
	constructor(...args) {
		let {id, value} = args[args.length - 1];
		this.id = id;
		this.weightedValue = value;
		this.weightedValueDetails = {mods: value};
	}
});
const TradeQuery = require('../src/services/tradeQuery/TradeQuery');

// `values` are the sums of all listed items, high to low
const search = async (values, minValue = 0, pageSize = 50) => {
	let requests = [];
	TradeQuery.searcher = {
		get: async (version2, league, sessionId, stopObj, {query}) => {
			let {min, max = Infinity} = query.stats[0].value;
			requests.push({min, max});
			let matches = values.map((value, id) => ({id, value})).filter(({value}) => value >= min && value <= max);
			return {id: 'search', total: matches.length, result: matches.slice(0, pageSize)};
		},
	};
	TradeQuery.itemGetter = {get: async (version2, sessionId, stopObj, searchId, item) => item, flush: () => 0};
	let params = {
		minValue,
		defenseProperties: {},
		toApiQueryParams: async (version2, overrides) => {
			let {minValue: min, maxValue: max} = {minValue, ...overrides};
			return {query: {status: {option: 'online'}, stats: [{value: {min, max}}], filters: {}}};
		},
	};
	let tradeQuery = new TradeQuery(params, true, 'league', '');
	await tradeQuery.writeItemsToStream();
	return {requests, ids: new Set(tradeQuery.itemStream.written.flat().map(({id}) => id))};
};
const range = (n, f) => Array.from({length: n}, (_, i) => f(i));

describe('trade query paging', () => {
	it('continues from the last value until there are no more items', async () => {
		let {requests, ids} = await search(range(120, i => 200 - i));
		assert.deepStrictEqual(requests.map(({max}) => max), [Infinity, 151, 102]);
		assert.strictEqual(ids.size, 120);
	});
	it('does not page when everything fits', async () => {
		assert.strictEqual((await search(range(50, i => 200 - i))).requests.length, 1);
	});
	it('stops at the page cap', async () => {
		assert.strictEqual((await search(range(1000, i => 2000 - i))).requests.length, 4);
	});
	it('stops when an entire page is tied', async () => {
		assert.strictEqual((await search(range(200, () => 10))).requests.length, 2);
	});
	it('does not page without a value', async () => {
		assert.strictEqual((await search(range(200, () => 0))).requests.length, 1);
	});
	it('keeps the min value, including the 0 fallback', async () => {
		assert.deepStrictEqual((await search(range(60, i => 100 - i), 10)).requests.map(({min}) => min), [10, 10]);
		assert.deepStrictEqual((await search(range(60, i => 100 - i), 500)).requests.map(({min}) => min), [500, 0, 0]);
	});
});
