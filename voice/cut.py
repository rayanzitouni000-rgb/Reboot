# cut the single ElevenLabs take (voice/take.mp3) into one clip per line: voice/clips/<key>.mp3
import json, os, subprocess
root = os.path.dirname(os.path.abspath(__file__)); L = json.load(open(os.path.join(root, 'lines.json')))
os.makedirs(os.path.join(root, 'clips'), exist_ok=True)
for k, (a, b, _) in L['cuts'].items():
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(root, 'take.mp3'), '-ss', str(a), '-to', str(b), '-af', 'afade=t=in:d=0.02,afade=t=out:st=%f:d=0.06' % (b - a - 0.06), '-ac', '1', '-b:a', '64k', os.path.join(root, 'clips', k + '.mp3')], check=True)
print('cut', len(L['cuts']))
