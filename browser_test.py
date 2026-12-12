"""Run with the web folder served on port 3000, Playwright and Chromium."""
import json, subprocess, shutil
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"),args=['--no-sandbox'])
    p=browser.new_page(viewport={"width":390,"height":844},reduced_motion="reduce")
    p.goto("http://localhost:3000/?seed=2")
    p.wait_for_selector(".hero")
    p.evaluate("""async()=>{const {deck}=await import('./engine.mjs')
      await Promise.all(deck.map(c=>{const img=new Image();img.src='cards/'+c+'.svg';return img.decode()}))}""")
    for seed in [2,98487]:
        p.goto(f"http://localhost:3000/?seed={seed}")
        observed=p.evaluate("""async()=>{
          const states=[],btn=document.querySelector('#flip')
          while(true){
            while(btn.disabled&&btn.textContent!=='Game over')await new Promise(r=>setTimeout(r,1))
            if(btn.textContent==='Game over')break
            if(document.documentElement.scrollWidth>innerWidth)throw Error('horizontal overflow')
            if(btn.textContent!=='Flip cards'){
              const pair=[...document.querySelectorAll('.card')].slice(-2)
              states.push(pair.map(c=>c.getAttribute('aria-label').split(',')[0]))
            }
            btn.click()
          }
          return states
        }""")
        expected=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
        import {Game,label} from './web/engine.mjs'
        const g=new Game(+process.argv[1]),arr=[]
        while(!g.outcome){
          g.step()
          if(g.pot.length)arr.push(g.pot.at(-1).slice(0,2).map(label))
          if(g.cycle)g.endLoop()
        }
        console.log(JSON.stringify(arr))""",str(seed)]))
        assert expected==observed
        print(seed,len(observed),p.inner_text('#result'))
