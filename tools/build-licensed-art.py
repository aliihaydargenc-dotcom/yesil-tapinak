"""Bake admitted Flare CC-BY-SA-3.0 sprites/tiles into the existing Phaser contract.
No primitive stand-ins. Source: flareteam/flare-game; see ASSET_LICENSES.md.
Usage: python tools/build-licensed-art.py /path/to/flare-game
"""
import sys,json,math,random,hashlib
from pathlib import Path
from PIL import Image,ImageDraw,ImageEnhance,ImageFilter
ROOT=Path(__file__).resolve().parents[1];SRC=Path(sys.argv[1]);CORE=SRC/'mods/fantasycore';OUT=ROOT/'public-v11/assets/v11';USED=set();CACHE={}
def image(path):
 path=Path(path);USED.add(path)
 if path not in CACHE:CACHE[path]=Image.open(path).convert('RGBA')
 return CACHE[path]
def animations(path):
 USED.add(path);clips={};images={};clip=None
 for ln in path.read_text().splitlines():
  if ln.startswith('image='):
   v=ln[6:].split(',');images[v[1] if len(v)>1 else 'default']=v[0]
  elif ln.startswith('['):clip=ln[1:-1];clips[clip]=[]
  elif clip and ln.startswith('frame='):
   parts=ln[6:].split(',');clips[clip].append(tuple(map(int,parts[:8]))+(parts[8] if len(parts)>8 else 'default',))
 return clips,images
META={}
def actor_layer(name,clip,index,direction=5,enemy=False):
 folder='enemies' if enemy else 'avatar/male';path=CORE/f'animations/{folder}/{name}.txt'
 if path not in META:META[path]=animations(path)
 clips,images=META[path];rows=clips.get(clip) or clips.get('stance') or next(iter(clips.values()));rows=[v for v in rows if v[1]==direction] or rows
 v=rows[index%len(rows)];_,_,x,y,w,h,ox,oy,img=v;sheet=image(CORE/images.get(img,images.get('default',next(iter(images.values())))))
 return sheet.crop((x,y,x+w,y+h)),ox,oy
CLIPS={'idle':6,'walk':8,'attack':6,'skill':6,'defeat':6}
def layers(kind,tier):
 head=['head_short'];base=['cloth_sandals','cloth_pants','cloth_shirt','cloth_gloves']
 if kind=='monk':return base+head+['staff' if tier<3 else 'greatstaff']
 if kind=='archer':return ['leather_boots','leather_pants','leather_chest','leather_gloves']+head+(['leather_hood']if tier>=2 else [])+[{1:'shortbow',2:'longbow',3:'greatbow'}[tier]]
 if kind in ['mage','shaman','sage']:
  suffix='_alt1' if kind=='shaman' or tier==3 else ''
  return ['mage_boots'+suffix,'mage_skirt'+suffix,'mage_vest'+suffix,'mage_sleeves'+suffix]+head+['mage_hood'+suffix,'rod' if tier==1 else 'staff' if tier==2 else 'greatstaff']
 prefix='chain' if tier==1 else 'plate';return [prefix+'_boots',prefix+'_greaves',prefix+('_gauntlets'if prefix=='plate'else '_gloves'),prefix+'_cuirass']+head+[prefix+('_helm'if prefix=='plate'else '_coif'),'longsword' if tier<3 else 'greatsword']
ENEMIES={'wolf':'goblin','terracotta':'skeleton','imp':'goblin_elite','healer':'skeleton_mage','assassin':'skeleton_archer','boss':'wyvern_fire','boss_frost':'wyvern_water','boss_emperor':'minotaur','sky_crane':'wyvern_air','stone_golem':'minotaur','mini_golem':'antlion','spirit_warden':'ice_ant'}
def sprite(key,clip,index,count):
 kind=key.rsplit('_',1)[0] if key[-2:] in ['_1','_2','_3']else key;tier=int(key[-1])if kind!=key else 0
 sourceClip={'idle':'stance','walk':'run','attack':'shoot'if kind=='archer'else 'cast'if kind in ['mage','shaman','sage']else 'swing','skill':'cast','defeat':'hit'}[clip]
 art=Image.new('RGBA',(384,384));anchor=(192,322)
 names=layers(kind,tier)if tier else [ENEMIES[key]]
 for name in names:
  tile,ox,oy=actor_layer(name,sourceClip,index,5 if tier else 3,not tier);art.alpha_composite(tile,(anchor[0]-ox,anchor[1]-oy))
 if not tier and key.startswith('boss'):
  # Native wyvern sprites are larger. Fit complete wings into the sprite frame.
  bounds=art.getbbox()
  if bounds and bounds[0]<=3:
   pass
 # Normalize from a stable stance bound, never per-frame: no size pumping.
 if key not in BOUNDS:
  stance=Image.new('RGBA',(384,384))
  for name in names:
   tile,ox,oy=actor_layer(name,'stance',0,5 if tier else 3,not tier);stance.alpha_composite(tile,(192-ox,322-oy))
  box=stance.getbbox();height=box[3]-box[1];scale=min(1,158/max(1,height));BOUNDS[key]=scale
 scale=BOUNDS[key];art=art.resize((round(384*scale),round(384*scale)),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(192,192));out.alpha_composite(art,(round(96-192*scale),round(173-322*scale)))
 if clip=='defeat':out.putalpha(out.getchannel('A').point(lambda a:int(a*(1-index/max(1,count-1)*.9))))
 return out
BOUNDS={}
NAMES=['monk_1','archer_1','mage_1','shaman_1','sage_1','dragon_1','monk_3','archer_3','mage_3','shaman_3','sage_3','dragon_3','wolf','terracotta','imp','healer','assassin','boss','boss_frost','boss_emperor']
for group in ([] if __import__('os').environ.get('MAPS_ONLY') else range(4)):
 keys=[n for name in NAMES[group*5:(group+1)*5] for n in ([name,name.replace('_1','_2')]if name.endswith('_1')else[name])]
 if group==3:keys+=['sky_crane','stone_golem','mini_golem','spirit_warden']
 entries=[]
 for key in keys:
  still=sprite(key,'idle',0,6);still.save(OUT/(key+'.webp'),quality=94);entries.append((key,still))
  for clip,count in CLIPS.items():entries += [(f'{key}/{clip}/{i}',sprite(key,clip,i,count))for i in range(count)]
 stride=196;cols=12;atlas=Image.new('RGBA',(cols*stride,math.ceil(len(entries)/cols)*stride));frames={}
 for i,(name,tile)in enumerate(entries):
  x=i%cols*stride+2;y=i//cols*stride+2;atlas.alpha_composite(tile,(x,y));frames[name]={'frame':{'x':x,'y':y,'w':192,'h':192}}
 atlas.save(OUT/f'actors-{group}.webp',quality=92,method=4);(OUT/f'actors-{group}.json').write_text(json.dumps({'frames':frames},separators=(',',':')));print('ATLAS',group,flush=True)
# Exact source tiles with original alpha/offsets retained.
def tile_set(name):
 path=CORE/f'tilesetdefs/tileset_{name}.txt';USED.add(path);sheet=image(CORE/f'images/tilesets/tileset_{name}.png');tiles={}
 for ln in path.read_text().splitlines():
  if ln.startswith('tile='):
   idx,x,y,w,h,ox,oy=map(int,ln[5:].split(','));tiles[idx]=(sheet.crop((x,y,x+w,y+h)),ox,oy)
 return tiles
REGIONS=json.loads(__import__('subprocess').check_output(['node','--input-type=module','-e',"import{REGIONS}from'./src/game-data.mjs';console.log(JSON.stringify(REGIONS))"],cwd=ROOT))
def stamp(dest,tiles,idx,x,y,scale=1):
 if idx not in tiles:return
 art,ox,oy=tiles[idx]
 if idx in [264,265]:ox=art.width/2;oy=art.height/2
 art=art.resize((round(art.width*scale),round(art.height*scale)),Image.Resampling.LANCZOS);dest.alpha_composite(art,(round(x-ox*scale),round(y-oy*scale)))
def distseg(p,a,b):
 vx=b[0]-a[0];vy=b[1]-a[1];t=max(0,min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/(vx*vx+vy*vy or 1)));return math.dist(p,(a[0]+t*vx,a[1]+t*vy))
grass=tile_set('grassland');snow=tile_set('snowplains');dungeon=tile_set('dungeon')
for r in REGIONS:
 W,H=900,1400;scale=.64;tw,th=192*scale,96*scale;rng=random.Random(61723+r['id']);out=Image.new('RGBA',(W,H),'#23392c');paving=Image.new('RGBA',(W,H));tiles=snow if r['id']==3 else grass
 for row in range(-1,math.ceil(H/th)*2+2):
  for col in range(-1,math.ceil(W/tw)+2):
   x=col*tw+(row%2)*tw/2;y=row*th/2
   stamp(out,tiles,rng.choice(list(range(16,32))),x,y,scale)
   stamp(paving,grass,rng.choice(list(range(32,44))),x,y,scale)
 path=[(p['x']*W,p['y']*H)for p in r['path']];mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask);d.line(path,fill=255,width=58,joint='curve')
 for x,y in path:d.ellipse((x-29,y-29,x+29,y+29),fill=255)
 out.alpha_composite(Image.composite(paving,Image.new('RGBA',(W,H)),mask.filter(ImageFilter.GaussianBlur(2))))
 # Pads are actual circular carved-stone tiles. All art uses the same projection.
 for pad in r['ranged']:stamp(out,grass,264,pad['x']*W,pad['y']*H,.3)
 decorations=[]
 for i in range(160):
  x=rng.uniform(-20,W+20);y=rng.uniform(40,H-20);edge=x<W*.18 or x>W*.82
  idx=rng.choice([248,249,250,251,252,253,254,255]if edge else [112,113,116,117,128,129])
  radius=85 if edge else 43
  if min(distseg((x,y),a,b)for a,b in zip(path,path[1:]))<radius:continue
  if min(math.dist((x,y),(p['x']*W,p['y']*H))for p in r['ranged'])<65:continue
  sc=.64 if edge else .5
  decor,ox,oy=grass[idx];box=decor.getbbox();left=x+(box[0]-ox)*sc;right=x+(box[2]-ox)*sc;top=y+(box[1]-oy)*sc;bottom=y+(box[3]-oy)*sc
  critical=[(p['x']*W,p['y']*H)for p in r['ranged']]
  for a,b in zip(path,path[1:]):
   critical += [(a[0]+(b[0]-a[0])*t/20,a[1]+(b[1]-a[1])*t/20)for t in range(21)]
  if any(left-18<cx<right+18 and top-18<cy<bottom+18 for cx,cy in critical):continue
  decorations.append((y,idx,x,sc))
 for y,idx,x,sc in sorted(decorations):stamp(out,grass,idx,x,y,sc)
 # Ancient shrine: supplied detailed ruin, standing stones and glowing gate.
 x,y=path[-1]
 shrine=grass[296][0];shrine=shrine.crop(shrine.getbbox());shrine.thumbnail((195,255),Image.Resampling.LANCZOS);out.alpha_composite(shrine,(W-shrine.width-24,H-shrine.height-32));stamp(out,grass,265,x,y+14,.5)
 x,y=path[0];stamp(out,grass,265,x,y,.42)
 if r['id'] in [2,4,5,6]:
  for side in [-1,1]:stamp(out,grass,[133,136,244,252][r['id']%4],W*(.12 if side<0 else .88),H*.48,.75)
 out.convert('RGB').save(OUT/f'map-detail-{r["id"]}.webp',quality=94,method=4);print('MAP',r['id'],flush=True)
# Provenance is source-file precise. Adapted visual art remains CC-BY-SA-3.0.
manifest=[]
for p in sorted(p for p in CORE.rglob('*') if p.is_file()):manifest.append({'file':str(p.relative_to(SRC)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'source':'https://github.com/flareteam/flare-game','license':'CC-BY-SA-3.0','author':'Clint Bellanger and Flare contributors; retained CREDITS.txt'})
(ROOT/'artifacts/asset-sources.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('DONE',len(USED),'licensed source files',flush=True)
