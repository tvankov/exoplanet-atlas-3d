# paints the NASA and JPL marks out of the textures of the rover model and packs the file again
# usage: python src/strip_rover_logos.py web/models/perseverance.glb (run once on the file as NASA publishes it)
import struct,json,io,sys
from PIL import Image,ImageDraw,ImageStat
p=sys.argv[1]
d=open(p,'rb').read()
n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); base=20+n+8
views=j['bufferViews']
data=[d[base+v.get('byteOffset',0):base+v.get('byteOffset',0)+v['byteLength']] for v in views]
def around(im,box):
    x0,y0,x1,y1=box; px=[]
    for x in range(x0,x1,3): px+=[im.getpixel((x,y0-3)),im.getpixel((x,y1+3))]
    for y in range(y0,y1,3): px+=[im.getpixel((x0-3,y)),im.getpixel((x1+3,y))]
    return tuple(sorted(c[k] for c in px)[len(px)//2] for k in range(3))
def paint(i,work):
    v=j['images'][i]['bufferView']; im=Image.open(io.BytesIO(data[v])).convert('RGB'); g=ImageDraw.Draw(im); work(im,g)
    out=io.BytesIO(); im.save(out,'JPEG',quality=92,subsampling=0); data[v]=out.getvalue(); j['images'][i]['mimeType']='image/jpeg'
def fill(boxes):
    def work(im,g):
        for b in boxes: g.rectangle(b,fill=around(im,b))
    return work
assert [j['images'][i]['name'] for i in (0,14,20)]==['mars_2020_03','arm_graphics','blade'], [x.get('name') for x in j['images']]
paint(0,fill([(394,840,470,890),(182,893,281,937)]))          # the words drilled as dots into the belly
paint(14,fill([(100,270,292,344),(424,32,496,96)]))            # both marks on the plate, the mission's emblem
def plates(im,g):
    g.rectangle((20,164,154,211),fill=around(im,(20,164,154,211)))
    grey=im.getpixel((893,450)); g.rectangle((884,394,1022,508),fill=grey)
    for x in (894,994):
        for y in (408,495): g.ellipse((x-8,y-8,x+8,y+8),fill=(48,44,42))
paint(20,plates)
blob=bytearray()
for v,b in zip(views,data):
    while len(blob)%4: blob.append(0)
    v['byteOffset']=len(blob); v['byteLength']=len(b); blob+=b
while len(blob)%4: blob.append(0)
j['buffers'][0]['byteLength']=len(blob)
text=json.dumps(j,separators=(',',':')).encode(); text+=b' '*(-len(text)%4)
open(p,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(text)+8+len(blob))+struct.pack('<I4s',len(text),b'JSON')+text+struct.pack('<I4s',len(blob),b'BIN\x00')+blob)
