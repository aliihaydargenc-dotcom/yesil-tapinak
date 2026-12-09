"""Original Yeşim illustrations. No source images. Pillow, deterministic geometry.
Limbs and accessories are separately positioned before each animation frame is baked.
"""
import json, math, random, hashlib, wave, struct
from pathlib import Path
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public-v11/assets/v11';OUT.mkdir(parents=True,exist_ok=True)
NAMES=['monk_1','archer_1','mage_1','shaman_1','sage_1','dragon_1','monk_3','archer_3','mage_3','shaman_3','sage_3','dragon_3','wolf','terracotta','imp','healer','assassin','boss','boss_frost','boss_emperor']
COLORS=['#62d8ad','#a6c874','#f5a65d','#78ccdf','#b4a0e4','#edc66c']
CLIPS={'idle':6,'walk':8,'attack':6,'skill':6,'defeat':6}
def atlas(name,entries,size=160,cols=12):
    stride=size+4;im=Image.new('RGBA',(cols*stride,math.ceil(len(entries)/cols)*stride));frames={}
    for i,(key,frame) in enumerate(entries):
        x=i%cols*stride+2;y=i//cols*stride+2;im.paste(frame,(x,y));frames[key]={'frame':{'x':x,'y':y,'w':frame.width,'h':frame.height}}
    im.save(OUT/(name+'.webp'),lossless=True,method=4);(OUT/(name+'.json')).write_text(json.dumps({'frames':frames},separators=(',',':')))
def actor(name,clip='idle',frame=0,count=6):
    im=Image.new('RGBA',(160,160));d=ImageDraw.Draw(im);kind=name.split('_')[0];tier=3 if name.endswith('_3') else 2 if name.endswith('_2') else 1
    enemy=kind not in ['monk','archer','mage','shaman','sage','dragon'];phase=frame/max(1,count-1);beat=math.sin(math.tau*frame/count)
    strike=math.sin(math.pi*phase) if clip in ['attack','skill'] else 0
    bob=abs(beat)*(3 if clip=='walk' else 1);cy=76-bob;ink='#172d32';gold='#e9cc86'
    col=COLORS[['monk','archer','mage','shaman','sage','dragon'].index(kind)] if not enemy else {'wolf':'#c2b8a2','terracotta':'#cc8f68','imp':'#d98687','healer':'#ac98ce','assassin':'#8897b5','boss':'#dc8568'}.get(kind,'#ce8a7e')
    if name=='boss_frost':col='#8bc4da'
    if name=='boss_emperor':col='#c3a3d7'
    def line(points,fill,width=5):d.line(points,fill=fill,width=width,joint='curve')
    def poly(points,fill,outline=ink):d.polygon(points,fill=fill);d.line(points+[points[0]],fill=outline,width=2,joint='curve')
    if name in ['sky_crane','stone_golem','mini_golem','spirit_warden']:
        if name=='sky_crane':
            poly([(76,73),(14,43+beat*14),(37,89),(72,98)],'#9ab8c7');poly([(84,73),(146,43+beat*14),(124,90),(85,99)],'#9ab8c7')
            poly([(73,63),(86,53),(96,65),(86,102),(73,111)],'#d4dacc');line([(85,62),(114,63)],gold,4)
        elif name=='spirit_warden':
            poly([(78,26),(108,54),(103,106),(80,132),(56,108),(51,55)],'#766e9f');poly([(80,43),(96,72),(80,101),(64,72)],'#c7eddf');line([(80,58),(80,86)],gold,3)
            d.arc((28,25,131,135),10+frame*24,130+frame*24,fill='#bde1e8',width=4)
        else:
            for x,step in [(59,beat*7),(102,-beat*7)]:poly([(x-11,98),(x+10,96),(x+14+step,129),(x-15+step,129)],'#677b78')
            poly([(49,58),(75,39),(110,54),(123,91),(101,113),(59,109),(37,85)],'#83928a')
            poly([(67,28),(94,25),(108,48),(87,65),(62,54)],'#b5b89c');line([(73,45),(80,45)],'#e7ce87',3);line([(91,45),(98,45)],'#e7ce87',3)
            line([(54,64),(70,81),(60,100)],'#435d59',3)
    elif kind=='wolf':
        for side in [-1,1]:
            for x in [55,98]:line([(x,94),(x+side*beat*8,119),(x+side*beat*8+9,121)],ink,9);line([(x,94),(x+side*beat*8,117)],col,5)
        poly([(29,84),(47,66),(99,68),(126,83),(109,104),(50,106)],col)
        poly([(99,69),(104,42),(116,61),(127,48),(135,88),(119,98)],col)
        d.ellipse((119,70,124,75),fill='#fff1b7');poly([(34,84),(13,63),(23,97),(49,101)],col)
    elif kind=='dragon':
        poly([(61,80),(22,37),(16,84),(46,105)],'#375e60');poly([(101,78),(140,31),(148,79),(116,104)],'#375e60')
        poly([(61,72),(49,124),(106,121),(104,74)],col);poly([(70,48),(97,35),(110,63),(95,79),(71,72)],col)
        line([(58,111),(30,130),(17,117)],col,9);line([(72,115),(68+beat*7,137),(82,137)],ink,7);line([(100,115),(104-beat*7,136),(116,136)],ink,7)
        d.ellipse((95,53,101,58),fill='#fff7cc');line([(107,68),(127+strike*16,66-strike*12)],gold,4)
    else:
        # Each lower leg, sleeve, forearm, face and weapon is independently drawn.
        for side in [-1,1]:
            x=80+side*14;step=side*beat*10 if clip=='walk' else 0
            line([(x,102),(x+step,129),(x+step+side*6,132)],ink,13);line([(x,102),(x+step,126)],'#415c60',8)
        poly([(59,67),(100,67),(110,113),(52,113)],ink)
        poly([(64,64),(95,64),(105,106),(80,120),(55,105)],col)
        poly([(72,66),(82,88),(91,66),(88,101),(76,107)],'#e4d1a5')
        line([(57,99),(102,99)],gold,4)
        for side in [-1,1]:
            x=80+side*21;reach=side*strike*15;handY=91-strike*(25 if clip=='skill' else 8)
            line([(x,70),(x+side*9,84),(x+side*14+reach,handY)],ink,15)
            line([(x,70),(x+side*9,84)],col,10);d.ellipse((x+side*14+reach-5,handY-5,x+side*14+reach+5,handY+5),fill='#e3c3a3',outline=ink,width=2)
        d.ellipse((65,35-bob,96,68-bob),fill='#e3c3a3',outline=ink,width=3)
        if kind in ['mage','shaman','sage','healer','imp']:
            poly([(58,43-bob),(79,10-bob),(104,44-bob)],col)
            line([(115,113),(121,41-strike*12)],'#8e7457',5);d.ellipse((113,29-strike*12,129,45-strike*12),fill=col,outline=gold,width=3)
        elif kind=='archer':
            poly([(61,46-bob),(68,24-bob),(91,24-bob),(103,47-bob)],col)
            d.arc((110-strike*9,45,142-strike*9,114),-80,80,fill=gold,width=4);line([(129-strike*9,47),(116-strike*19,81),(129-strike*9,112)],'#e6dfc4',2)
        elif kind in ['terracotta','boss','monk']:
            poly([(63,48-bob),(63,33-bob),(80,22-bob),(98,34-bob),(98,48-bob)],col)
            line([(115,102),(120+strike*15,42-strike*10)],gold,5)
            if kind=='boss':
                poly([(65,31),(49,13),(59,43)],gold);poly([(96,32),(111,12),(104,45)],gold)
        elif kind=='assassin':
            poly([(61,50),(64,30),(81,19),(98,30),(102,53)],col);line([(113,90),(135+strike*8,64)],'#dee9d5',5)
        line([(70,52-bob),(76,52-bob)],ink,2);line([(86,52-bob),(92,52-bob)],ink,2)
        if tier==2:
            line([(58,72),(65,63)],gold,7);line([(99,64),(108,73)],gold,7)
            d.ellipse((75,84,85,94),fill=gold)
        if tier==3:
            poly([(52,68),(40,62),(48,49),(65,62)],gold);poly([(96,62),(112,49),(121,64),(107,74)],gold)
            d.ellipse((73,83,87,97),fill='#b8f4d8',outline=gold,width=3)
    if clip=='skill':
        d.arc((26,18,136,135),int(phase*280),int(phase*280)+170,fill=gold,width=3)
    if clip=='defeat':
        im=im.rotate(-phase*75,resample=Image.Resampling.BICUBIC);im.putalpha(im.getchannel('A').point(lambda a:int(a*(1-phase*.85))))
    return im
for group in range(4):
    entries=[]
    base=NAMES[group*5:(group+1)*5]
    expanded=[n for name in base for n in ([name,name.replace('_1','_2')] if name.endswith('_1') else [name])]
    if group==3: expanded+=['sky_crane','stone_golem','mini_golem','spirit_warden']
    for name in expanded:
        still=actor(name);still.save(OUT/(name+'.webp'),lossless=True);entries.append((name,still))
        for clip,n in CLIPS.items():
            entries += [(f'{name}/{clip}/{f}',actor(name,clip,f,n)) for f in range(n)]
    atlas(f'actors-{group}',entries)
# Shared original scalar stamps.
entries=[]
for name,rx,ry in [('glow',42,42),('fog',47,30),('shadow',44,23),('spark',35,35)]:
    im=Image.new('RGBA',(96,96),'white');im.putalpha(Image.frombytes('L',(96,96),bytes(int(255*max(0,1-math.hypot((x-48)/rx,(y-48)/ry))**2) for y in range(96) for x in range(96))));entries.append((name,im))
im=Image.new('RGBA',(96,96));ImageDraw.Draw(im).ellipse((20,34,76,62),fill='#e1e9be');entries += [('leaf',im),('pixel',Image.new('RGBA',(4,4),'white'))];atlas('battle',entries,96,6)
# All routes and platforms are derived from gameplay data, never from legacy artwork.
import subprocess
regions=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {REGIONS} from './src/game-data.mjs';console.log(JSON.stringify(REGIONS))"],cwd=ROOT))
palettes=[('#183e38','#24574a','#b0ac87'),('#3e3933','#685044','#c2aa87'),('#2d4c5b','#527786','#c7d8d1'),('#382e35','#6d4140','#b79b86'),('#2c3c48','#485868','#b4aaa6'),('#314a4a','#4b7064','#d7ccab')]
for r in regions:
    W,H=720,1120;bg,land,road=palettes[r['id']-1];im=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(im);rng=random.Random(r['id']*772)
    # Quiet geometric landscape with consistent upper-left light.
    for i in range(240):
        x=rng.randrange(W);y=rng.randrange(H);rad=rng.randrange(10,36)
        d.polygon([(x-rad,y),(x,y-rad//2),(x+rad,y),(x,y+rad//2)],fill=land)
    path=[(round(p['x']*W),round(p['y']*H)) for p in r['path']]
    for width,col in [(62,'#142d30'),(54,'#777b69'),(46,road),(34,road)]:d.line(path,fill=col,width=width,joint='curve')
    for p in path:d.ellipse((p[0]-22,p[1]-22,p[0]+22,p[1]+22),fill=road)
    for a,b in zip(path,path[1:]):
        dist=math.dist(a,b)
        for i in range(1,max(2,int(dist/22))):
            t=i/max(2,int(dist/22));x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t
            d.line((x-11,y-3,x+10,y+2),fill='#92967d',width=2)
    for p in r['ranged']:
        x=p['x']*W;y=p['y']*H
        d.ellipse((x-25,y-9,x+27,y+20),fill='#142e30');d.ellipse((x-25,y-17,x+25,y+12),fill='#8d9e8e',outline='#d0d1a7',width=3);d.ellipse((x-16,y-12,x+16,y+7),fill='#425d54',outline='#aebc96',width=2)
        d.line((x-5,y-2,x+5,y-2),fill='#d5d9b2',width=2)
    # Dense border foliage is kept out of tactical center and pads.
    for side in [0,1]:
        for i in range(18):
            x=rng.randint(-20,65) if not side else rng.randint(W-65,W+20);y=rng.randrange(80,H-40)
            d.ellipse((x-28,y+16,x+39,y+38),fill='#132d30');d.rectangle((x-5,y-8,x+4,y+26),fill='#786651')
            for dx,dy,rad in [(-18,0,26),(16,-3,25),(0,-24,30)]:d.ellipse((x+dx-rad,y+dy-rad,x+dx+rad,y+dy+rad),fill=land,outline='#64866a',width=2)
    # Gate at route end, entry crystal.
    x,y=path[-1];d.rectangle((x-37,y-14,x+37,y+27),fill='#687d70',outline='#d1ce9e',width=3);d.rectangle((x-19,y-1,x+19,y+29),fill='#102e2c')
    for yy,ww in [(y-18,52),(y-38,39)]:d.polygon([(x-ww,yy),(x,yy-25),(x+ww,yy),(x+ww+8,yy+6),(x-ww-8,yy+6)],fill='#3b8874',outline='#d0c28b')
    x,y=path[0];d.polygon([(x,y-20),(x+11,y),(x,y+16),(x-11,y)],fill='#d0b0d3',outline='#f1dce7')
    im.save(OUT/f'map-detail-{r["id"]}.webp',quality=94);Image.new('RGBA',(2,2)).save(OUT/f'surface-{r["id"]}.webp',lossless=True)
# Original warm sampled plucks / low percussion, baked offline, no external audio.
SR=22050
keys=['ambience','bgm','arrow','slash','staff','metal','fire','thunder','boss','coin','chime','magic','kiai1','kiai2','kiai3','swoosh_hi','hit_epic','hit_sub','expl_hi','swap']
for index,key in enumerate(keys):
    duration=16 if key in ['bgm','ambience'] else .38; samples=[];rng=random.Random(index+33);low=0
    for i in range(int(SR*duration)):
        t=i/SR
        if key=='ambience':
            low+=(rng.random()*2-1-low)*.004
            value=low*.6*(.65+.25*math.sin(math.tau*t/16))*min(1,t*2,(16-t)*2)
        elif key=='bgm':
            value=0
            for note,start in [(130.81,0),(164.81,2),(196,4),(261.63,6),(174.61,8),(196,10),(164.81,12),(146.83,14)]:
                age=(t-start)%16
                value+=.11*math.sin(math.tau*note*age)*math.exp(-age*.75)+.035*math.sin(math.tau*note*2.003*age)*math.exp(-age*1.5)
            value*=min(1,t*3,(16-t)*3)
        else:
            low+=(rng.random()*2-1-low)*.12;freq=[196,293.66,146.83,220,98][index%5]
            value=(math.sin(math.tau*freq*t)*.19+math.sin(math.tau*freq*2.01*t)*.07+low*.22)*math.exp(-t*14)*min(1,t*500)
        samples.append(struct.pack('<h',round(max(-.9,min(.9,value))*32767)))
    with wave.open(str(OUT/(key+'.wav')),'wb') as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes(b''.join(samples))
manifest=[{'file':str(p.relative_to(ROOT/'public-v11')),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'author':'Yeşim Tapınak V11 contributors','source':'tools/build-v11-art.py','license':'CC0-1.0','modifications':'Original generated geometry and PCM, no third-party source'} for p in sorted(OUT.iterdir()) if p.is_file()]
(ROOT/'ASSET_MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(f'Generated {len(manifest)} original assets')
