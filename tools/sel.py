"""Choose which BodyParts3D parts go into the torso. Writes sel.json and want.txt."""
import re,json
P={}
for l in open('parts.txt',errors='ignore'):
    a=l.rstrip('\n').split('\t')
    if len(a)>=2:P[a[0]]=a[-1]
have={re.search(r'((FMA|BP)\d+)(?:nsn)?\.stl',l).group(1):l.strip() for l in open('stl.txt') if re.search(r'((FMA|BP)\d+)(?:nsn)?\.stl',l)}
G={}
def add(cls,pat,ex=None):
    for k in have:
        n=P.get(k,'')
        if k in G: continue
        if re.fullmatch(pat,n) and not(ex and re.search(ex,n)): G[k]=(cls,n)
add('skin','skin'); add('ear','ear'); add('nose','set of nasal cartilages')
add('teeth','.*tooth')
add('gum','gingiva.*')
add('cart','.*costal cartilage|thyroid cartilage|intervertebral disk.*|xiphoid process')
add('bone','.*(rib|vertebra|clavicle|scapula|humerus|nasal bone|lacrimal bone|maxilla|palatine bone|parietal bone|temporal bone|zygomatic bone|inferior nasal concha)|frontal bone|occipital bone|sphenoid bone|ethmoid|vomer|mandible|hyoid bone|atlas|axis|body of sternum|manubrium|sacrum|(left|right) hip bone')
add('eye','eyeball'); add('nerve','.*optic nerve')
add('brain','.*(gyrus|lobule|lobe precuneus|insula)|cerebellum|pons|medulla oblongata|midbrain|(left|right) occipital lobe|.*superior parietal lobule.*|white matter.*')
add('lung','.*lobe of.*lung'); add('heart','wall of heart'); add('liver','liver'); add('stomach','stomach')
add('spleen','spleen'); add('kidney','(left|right) kidney'); add('colon','colon|appendix|rectum'); add('gut','jejunum|ileum|duodenum')
add('panc','pancreas'); add('gall','gallbladder'); add('airway','trachea|bronchus'); add('esoph','esophagus')
add('art','.*(aorta|artery|coronary artery)$','pulmonary'); add('vein','.*(vein|vena cava|coronary sinus|cardiac veins)$|pulmonary artery|.*veins of left ventricle','pulmonary vein'); add('art','pulmonary vein')
json.dump({k:[*G[k],have[k]] for k in G},open('sel.json','w'))
from collections import Counter
print(len(G),Counter(v[0] for v in G.values()))
print([v[1] for v in G.values() if v[0]=='brain'])
open('want.txt','w').write('\n'.join(have[k] for k in G))
