import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {initial,earn,recalc,encode} from '../node_modules/.candy-test/fixture.js'
const g=initial()
earn(g,'1e42')
g.owned=g.owned.map((_,i)=>i<Number(process.argv[2])?45-i:0)
g.levels=g.levels.map(()=>3)
g.activities.crystals=12;g.activities.variant=1;g.activities.age=36000000
recalc(g);g.notes=[]
const b=await chromium.launch({channel:'chrome'})
const page=await b.newPage({viewport:{width:1813,height:868}})
page.on('pageerror',console.log)
page.on('console',m=>console.log(m.text()))
await page.route('**/*',r=>{let u=new URL(r.request().url());if(u.pathname.endsWith('.css'))return r.fulfill({body:readFileSync('dist'+u.pathname,'utf8')+process.argv[3],contentType:'text/css'})
return r.fulfill({path:'dist'+(u.pathname==='/'?'/index.html':u.pathname)})})
await page.addInitScript(s=>{localStorage.setItem('candy.clicker',s);setInterval(()=>console.log(document.querySelector('.counters')?.textContent),1000)},encode(g))
const timer=setTimeout(async()=>{console.log('stalled');await b.close();process.exit(1)},6500)
await page.goto('https://shop.test/')
console.log('loaded')
await page.waitForTimeout(1400)
console.log(await page.locator('#candy').boundingBox({timeout:3800}))
await b.close()
clearTimeout(timer)
