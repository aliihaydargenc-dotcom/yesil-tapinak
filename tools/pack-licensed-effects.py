import json,sys
from pathlib import Path
from PIL import Image
SRC=Path(sys.argv[1])/'mods/fantasycore';OUT=Path('public-v11/assets/v11')
old=Image.open(OUT/'battle.webp').convert('RGBA');data=json.loads((OUT/'battle.json').read_text());entries=[]
for key,value in data['frames'].items():
 if '/' in key:continue
 f=value['frame'];entries.append((key,old.crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']))))
for name in ['fireball','lightning']:
 text=(SRC/f'animations/powers/{name}.txt').read_text();sheet=Image.open(SRC/f'images/powers/{name}.png').convert('RGBA')
 for line in text.splitlines():
  if not line.startswith('frame='):continue
  frame,direction,x,y,w,h,ox,oy=map(int,line[6:].split(',')[:8])
  if direction!=0:continue
  crop=sheet.crop((x,y,x+w,y+h));crop.thumbnail((100,100),Image.Resampling.LANCZOS);im=Image.new('RGBA',(112,112));im.alpha_composite(crop,((112-crop.width)//2,(112-crop.height)//2));entries.append((f'{name}/{frame}',im))
stride=116;atlas=Image.new('RGBA',(stride*6,stride*((len(entries)+5)//6)));frames={}
for i,(key,im)in enumerate(entries):
 x=i%6*stride+2;y=i//6*stride+2;atlas.alpha_composite(im,(x,y));frames[key]={'frame':{'x':x,'y':y,'w':im.width,'h':im.height}}
atlas.save(OUT/'battle.webp',quality=95);(OUT/'battle.json').write_text(json.dumps({'frames':frames},separators=(',',':')));print('Packed',len(entries),'combat frames')
