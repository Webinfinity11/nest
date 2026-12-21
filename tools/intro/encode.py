# Composites the passes onto the page colour, shadow tinted navy and gone before the camera lands, then encodes.
import json,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
R='/tmp/nest-render/'; OUT='/Users/data/Desktop/nest/nest/public/intro/'
path=json.load(open(R+'path.json')); BG=(237,240,248); NAVY=(38,48,88)
for k,name in (('l','building'),('p','building-portrait')):
    def one(i):
        a=Image.open(f'{R}frames/{k}t{i:04d}.png').convert('RGBA'); f=.42*max(0,1-path[i][1]/.35)
        sh=Image.open(f'{R}frames/{k}s{i:04d}.png').convert('RGBA').getchannel('A').resize(a.size,Image.BICUBIC).point(lambda v:round(v*f))
        b=Image.new('RGBA',a.size,BG+(255,)); l=Image.new('RGBA',a.size,NAVY+(0,)); l.putalpha(sh); b.alpha_composite(l); b.alpha_composite(a); b.convert('RGB').save(f'{R}comp/{k}{i:04d}.png',compress_level=1)
    with ThreadPoolExecutor(8) as ex: list(ex.map(one,range(151)))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','30','-i',f'{R}comp/{k}%04d.png','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryslow','-crf','23','-profile:v','high','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv','-movflags','+faststart',f'{OUT}{name}.mp4'],check=True)
