import sys,os
from PIL import Image
out,cols,*n=sys.argv[1:];D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots','');im=[Image.open(D+x+'.png').convert('RGB') for x in n];c=int(cols);w=max(i.width for i in im)+8;h=max(i.height for i in im)+8;r=-(-len(im)//c)
o=Image.new('RGB',(w*c,h*r))
for k,i in enumerate(im):o.paste(i,(k%c*w,k//c*h))
o.save(D+out+'.png')
