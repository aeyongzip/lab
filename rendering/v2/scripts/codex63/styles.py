"""Seven five-second studies. No original movies, textures, or models are inputs.
Usage: python -B styles.py [ink clean-info soft-flat pixel-quest vintage-engraving clay-diorama noir-cinematic]
FFMPEG may point to a static build including libx264 and libwebp. Windows fonts are
used by the vector studies. For the 3D studies use a Windows OpenGL 3.3+ session.
"""
from pathlib import Path
import os
import subprocess
import sys
import time


OUT = Path(__file__).resolve().parents[2] / 'media/codex63'
W, H = 1920, 1080
STUDIES = {'ink': 123, 'clean-info': 121, 'soft-flat': 119, 'pixel-quest': 121,
           'vintage-engraving': 118, 'clay-diorama': 124, 'noir-cinematic': 126}

def render(selected):
    ffmpeg = [os.environ.get('FFMPEG','ffmpeg'), '-y','-v','error','-threads','3','-filter_threads','2']
    OUT.mkdir(parents=True, exist_ok=True)
    gpu = None
    for name in selected:
        path = OUT / ('style-'+name+'.mp4')
        poster = STUDIES[name]
        start = time.monotonic()
        if name in ['clay-diorama','noir-cinematic']:
            from styles_gpu import context
            gpu = gpu or context()
            frame = lambda n: gpu(n, name=='noir-cinematic')
        else:
            import styles_draw
            frame = styles_draw.make(name)
        args=ffmpeg+['-f','rawvideo','-vcodec','rawvideo','-s','1920x1080','-pix_fmt','rgb24',
            '-framerate','30','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709',
            '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
            '-c:v','libx264','-crf','16','-preset','veryfast','-threads','4','-g','60',
            '-pix_fmt','yuv420p','-movflags','+faststart',str(path)]
        with subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
            for n in range(150):
                proc.stdin.write(frame(n))
            proc.stdin.close()
            if proc.wait():
                raise RuntimeError(str(path))
        subprocess.run(ffmpeg+['-i',str(path),'-vf',f'select=eq(n\\,{poster}),scale=960:540:flags=lanczos',
            '-frames:v','1','-quality','92',str(path.with_suffix('.webp'))],check=True)
        print(name, round(time.monotonic()-start,2),'s',path.stat().st_size,'bytes',flush=True)

if __name__=='__main__':
    render(sys.argv[1:] or STUDIES)
