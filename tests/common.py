"""Checks shared by every app: page errors, sideways overflow, small targets and text contrast at three sizes."""
AUDIT = r'''()=>{const out=[];const W=document.documentElement;if(W.scrollWidth>innerWidth+1)out.push('sideways '+W.scrollWidth+'>'+innerWidth);
const lum=c=>{const a=c.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*a[0]+.7152*a[1]+.0722*a[2]},P=c=>(c.match(/[\d.]+/g)||[]).map(Number);
const vis=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'};
for(const b of document.querySelectorAll('button,a,select,input:not([type=checkbox]):not([type=range])')){if(!vis(b)||b.closest('svg'))continue;const r=b.getBoundingClientRect();if(r.height<30||r.width<30)out.push('small '+Math.round(r.width)+'x'+Math.round(r.height)+' '+b.textContent.trim().slice(0,20))}
const w=document.createTreeWalker(document.body,4);while(w.nextNode()){const n=w.currentNode,e=n.parentElement;if(!n.textContent.trim()||e.closest('svg,script,style,.quiet,iframe,:disabled')||!vis(e))continue;const s=getComputedStyle(e);let b=e,bg=null;while(b){const c=getComputedStyle(b),q=P(c.backgroundColor);if(c.backgroundImage!=='none'){bg=null;break}if(q.length&&(q[3]===undefined||q[3]>.85)){bg=q;break}b=b.parentElement}if(!bg)continue;const f=P(s.color),A=lum(f),B=lum(bg),k=(Math.max(A,B)+.05)/(Math.min(A,B)+.05),big=parseFloat(s.fontSize)>=24||(parseFloat(s.fontSize)>=18.6&&s.fontWeight>=700);if(k<(big?3:4.5))out.push('contrast '+k.toFixed(2)+' '+n.textContent.trim().slice(0,24));if(parseFloat(s.fontSize)<12)out.push('tiny '+s.fontSize+' '+n.textContent.trim().slice(0,20))}return [...new Set(out)]}'''
class Run:
    def __init__(s, browser, url):
        s.b, s.url, s.errors, s.bad, s.n = browser, url, [], [], 0
    def page(s, w=390, h=844, q='', **k):
        c = s.b.new_context(viewport={'width': w, 'height': h}, **k); g = c.new_page()
        g.on('pageerror', lambda e: s.errors.append(str(e))); g.on('console', lambda m: s.errors.append(m.text) if m.type == 'error' else None)
        g.goto(s.url + q); g.wait_for_timeout(350); return g
    def ok(s, name, v):
        s.n += 1; print('pass' if v else 'FAIL', name)
        if not v: s.bad.append(name)
    def audit(s, g, name):
        r = g.evaluate(AUDIT); s.ok(f'layout {name} {r if r else ""}', not r)
    def end(s):
        s.ok(f'no page errors {s.errors[:3] if s.errors else ""}', not s.errors); print(f'{s.n - len(s.bad)} of {s.n} passed'); raise SystemExit(bool(s.bad))
