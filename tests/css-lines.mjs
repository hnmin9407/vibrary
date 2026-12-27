/** CSS도 한 파일이 250줄을 넘지 않게 막는다 */
import { readdirSync, readFileSync } from 'node:fs'

const [DIR, MAX] = ['src/styles', 250]
const lines = name =>
  readFileSync(`${DIR}/${name}`, 'utf8')
    .split('\n')
    .filter(line => line.trim()).length
const long = readdirSync(DIR).filter(name => lines(name) > MAX)
if (long.length) {
  console.error(`${MAX}줄을 넘은 CSS: ${long.join(', ')}`)
  process.exitCode = 1
}
