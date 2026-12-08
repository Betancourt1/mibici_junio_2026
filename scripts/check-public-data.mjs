import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { MONTH_MANIFEST } from '../src/data/manifest.js'

const directory = process.argv[2] ?? 'public/data/hours'
const expected = new Set()
const stations = new Set(MONTH_MANIFEST.stations.map(({ id }) => id))
let tripCount = 0

for (const { date, hours } of MONTH_MANIFEST.days) {
  for (const { hour, count } of hours) {
    const filename = `${date}-${String(hour).padStart(2, '0')}.json`
    expected.add(filename)
    const data = JSON.parse(readFileSync(join(directory, filename), 'utf8'))
    assert.deepEqual(Object.keys(data).sort(), ['date', 'hour', 'routes', 'trips'], filename)
    assert.ok(data.date === date && data.hour === hour && data.trips.length === count, filename)
    assert.ok(data.routes.every(route =>
      Array.isArray(route) && route.length > 0 && route.every(point =>
        Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))), filename)
    for (const row of data.trips) {
      assert.ok(Array.isArray(row) && row.length === 5 && row.every(Number.isFinite),
        `Unexpected public trip schema in ${filename}`)
      const [start, duration, origin, destination, route] = row
      assert.ok(start >= 0 && start < 3600 && duration >= 0 &&
        stations.has(origin) && stations.has(destination) &&
        Number.isInteger(route) && route >= 0 && route < data.routes.length, filename)
    }
    tripCount += count
  }
}
assert.deepEqual(new Set(readdirSync(directory)), expected, 'Unexpected public trip data files')
assert.equal(tripCount, MONTH_MANIFEST.summary.mappedTrips)
console.log(`Public data verified: ${tripCount} trips across ${expected.size} hourly files`)
