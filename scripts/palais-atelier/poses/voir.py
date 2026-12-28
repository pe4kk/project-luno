import sys; from PIL import Image
n,b,z,o=sys.argv[1],eval(sys.argv[2]),float(sys.argv[3]),sys.argv[4]
im=Image.open(f'/tmp/atelier/ph/{n}.jpg').crop(b); im.resize((int(im.width*z),int(im.height*z))).save(o)
