import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':390,'height':844})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/form/index.html');await pg.wait_for_timeout(800)
        await pg.screenshot(path='g0.png',full_page=True)
        await pg.click('#next')
        await pg.click('text=Sou a profissional e tenho equipe'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='g1.png',full_page=True)
        await pg.click('#tstBtn'); await pg.click('#fillTest'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='g7.png',full_page=True)
        for i in [3,4,6]:
            await pg.click(f'[data-go="{i}"]'); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'g{i}.png',full_page=True)
        await pg.click('[data-go="7"]'); await pg.click('#send'); await pg.wait_for_timeout(400)
        await pg.click('#tstBtn'); await pg.click('#seeResp'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='g8.png',full_page=True)
        print('errors',errs,'sw',await pg.evaluate('document.documentElement.scrollWidth'))
        pg2=await b.new_page(viewport={'width':1280,'height':900},color_scheme='dark')
        await pg2.goto('file:///home/claude/form/index.html');await pg2.wait_for_timeout(600)
        await pg2.screenshot(path='gd.png')
        await b.close()
asyncio.run(main())
